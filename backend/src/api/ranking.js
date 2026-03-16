import express from 'express';
import { authenticateToken } from './auth.js';
import { getDatabase } from '../config/database.js';

const router = express.Router();

// 生成每日排行榜（后台任务，可以由定时器调用）
async function generateDailyRankings() {
  const db = await getDatabase();
  const today = new Date().toISOString().split('T')[0];

  // 获取所有用户并按积分排序
  const users = db.prepare(`
    SELECT id, username, nickname, avatar, grade, level, total_points
    FROM users
    ORDER BY total_points DESC, level DESC, created_at ASC
  `).all();

  // 保存今日排行榜快照
  const insert = db.prepare(`
    INSERT INTO daily_rankings (user_id, rank, points, level, record_date)
    VALUES (?, ?, ?, ?, ?)
  `);

  users.forEach((user, index) => {
    insert.run(user.id, index + 1, user.total_points, user.level, today);
  });

  console.log(`✅ 已生成 ${today} 的排行榜，共 ${users.length} 名用户`);
}

// 获取全球排行榜
router.get('/leaderboard', authenticateToken, async (req, res) => {
  try {
    const { type = 'points', period = 'all', limit = 100 } = req.query;
    const db = await getDatabase();

    let orderBy = 'total_points';
    if (type === 'level') orderBy = 'level';
    if (type === 'exp') orderBy = 'exp';

    let dateFilter = '';
    if (period === 'today') {
      dateFilter = `AND DATE(u.created_at) = DATE('now')`;
    } else if (period === 'week') {
      dateFilter = `AND DATE(u.created_at) >= DATE('now', '-7 days')`;
    } else if (period === 'month') {
      dateFilter = `AND DATE(u.created_at) >= DATE('now', '-30 days')`;
    }

    const leaderboard = db.prepare(`
      SELECT
        u.id,
        u.username,
        COALESCE(u.nickname, u.username) as nickname,
        u.avatar,
        u.grade,
        u.level,
        u.total_points,
        u.exp,
        p.name as pet_name,
        p.skin_id,
        ps.emoji as pet_emoji
      FROM users u
      LEFT JOIN pets p ON u.id = p.user_id
      LEFT JOIN pet_skins ps ON p.skin_id = ps.id
      WHERE 1=1 ${dateFilter}
      ORDER BY ${orderBy} DESC, u.created_at ASC
      LIMIT ?
    `).all(parseInt(limit));

    // 为每个用户添加排名和本周进步
    const leaderboardWithProgress = await Promise.all(
      leaderboard.map(async (user, index) => {
        // 获取本周进步（积分增长）
        const weekProgress = db.prepare(`
          SELECT
            COALESCE(SUM(amount), 0) as week_gain
          FROM points
          WHERE user_id = ? AND DATE(created_at) >= DATE('now', '-7 days')
        `).get(user.id);

        // 获取本周学习统计
        const weekStats = db.prepare(`
          SELECT
            COUNT(*) as total_battles,
            SUM(CASE WHEN correct = 1 THEN 1 ELSE 0 END) as correct_answers
          FROM study_records
          WHERE user_id = ? AND DATE(created_at) >= DATE('now', '-7 days')
        `).get(user.id);

        // 获取PK胜率
        const pkStats = db.prepare(`
          SELECT
            COUNT(*) as total_pk,
            SUM(CASE WHEN winner_id = ? THEN 1 ELSE 0 END) as wins
          FROM pk_battles
          WHERE (user1_id = ? OR user2_id = ?)
            AND status = 'finished'
        `).get(user.id, user.id, user.id);

        const winRate = pkStats.total_pk > 0
          ? Math.round((pkStats.wins / pkStats.total_pk) * 100)
          : 0;

        return {
          ...user,
          rank: index + 1,
          weekProgress: weekProgress.week_gain || 0,
          weekBattles: weekStats.total_battles || 0,
          winRate
        };
      })
    );

    res.json({
      type,
      period,
      leaderboard: leaderboardWithProgress
    });
  } catch (error) {
    console.error('获取排行榜错误:', error);
    res.status(500).json({ error: '获取排行榜失败' });
  }
});

// 获取好友排行榜
router.get('/friends', authenticateToken, async (req, res) => {
  try {
    const { type = 'points' } = req.query;
    const db = await getDatabase();

    // 获取好友列表（已接受的）
    const friends = db.prepare(`
      SELECT
        CASE
          WHEN f.user_id = ? THEN f.friend_id
          ELSE f.user_id
        END as friend_id
      FROM friendships f
      WHERE (f.user_id = ? OR f.friend_id = ?)
        AND f.status = 'accepted'
    `).all(req.userId, req.userId, req.userId);

    if (friends.length === 0) {
      return res.json({
        leaderboard: [],
        message: '还没有好友，快去添加吧！'
      });
    }

    const friendIds = friends.map(f => f.friend_id);
    friendIds.push(req.userId); // 包含自己

    let orderBy = 'total_points';
    if (type === 'level') orderBy = 'level';
    if (type === 'exp') orderBy = 'exp';

    const leaderboard = db.prepare(`
      SELECT
        u.id,
        u.username,
        COALESCE(u.nickname, u.username) as nickname,
        u.avatar,
        u.grade,
        u.level,
        u.total_points,
        u.exp,
        p.name as pet_name,
        p.skin_id,
        ps.emoji as pet_emoji
      FROM users u
      LEFT JOIN pets p ON u.id = p.user_id
      LEFT JOIN pet_skins ps ON p.skin_id = ps.id
      WHERE u.id IN (${friendIds.map(() => '?').join(',')})
      ORDER BY ${orderBy} DESC, u.created_at ASC
    `).all(...friendIds);

    // 添加排名信息
    const leaderboardWithRank = leaderboard.map((user, index) => ({
      ...user,
      rank: index + 1,
      isMe: user.id === req.userId
    }));

    res.json({
      type,
      leaderboard: leaderboardWithRank
    });
  } catch (error) {
    console.error('获取好友排行榜错误:', error);
    res.status(500).json({ error: '获取好友排行榜失败' });
  }
});

// 获取班级排行榜（按年级分组）
router.get('/class', authenticateToken, async (req, res) => {
  try {
    const { grade, type = 'points' } = req.query;
    const db = await getDatabase();

    // 如果没有指定年级，使用用户的年级
    let targetGrade = grade;
    if (!targetGrade || targetGrade === 'all') {
      const user = db.prepare('SELECT grade FROM users WHERE id = ?').get(req.userId);
      targetGrade = user ? user.grade : null;
    }

    let orderBy = 'total_points';
    if (type === 'level') orderBy = 'level';
    if (type === 'exp') orderBy = 'exp';

    let leaderboard;
    if (targetGrade && !isNaN(parseInt(targetGrade))) {
      leaderboard = db.prepare(`
        SELECT
          u.id,
          u.username,
          COALESCE(u.nickname, u.username) as nickname,
          u.avatar,
          u.grade,
          u.level,
          u.total_points,
          u.exp,
          p.name as pet_name,
          p.skin_id,
          ps.emoji as pet_emoji
        FROM users u
        LEFT JOIN pets p ON u.id = p.user_id
        LEFT JOIN pet_skins ps ON p.skin_id = ps.id
        WHERE u.grade = ?
        ORDER BY ${orderBy} DESC, u.created_at ASC
        LIMIT 50
      `).all(parseInt(targetGrade));
    } else {
      // No grade filter - return all users
      leaderboard = db.prepare(`
        SELECT
          u.id,
          u.username,
          COALESCE(u.nickname, u.username) as nickname,
          u.avatar,
          u.grade,
          u.level,
          u.total_points,
          u.exp,
          p.name as pet_name,
          p.skin_id,
          ps.emoji as pet_emoji
        FROM users u
        LEFT JOIN pets p ON u.id = p.user_id
        LEFT JOIN pet_skins ps ON p.skin_id = ps.id
        ORDER BY ${orderBy} DESC, u.created_at ASC
        LIMIT 50
      `).all();
    }

    // 添加排名信息
    const leaderboardWithRank = leaderboard.map((user, index) => ({
      ...user,
      rank: index + 1,
      isMe: user.id === req.userId
    }));

    res.json({
      grade: targetGrade ? parseInt(targetGrade) : null,
      type,
      leaderboard: leaderboardWithRank
    });
  } catch (error) {
    console.error('获取班级排行榜错误:', error);
    res.status(500).json({ error: '获取班级排行榜失败' });
  }
});

// 获取我的排名
router.get('/my-position', authenticateToken, async (req, res) => {
  try {
    const { type = 'points' } = req.query;
    const db = await getDatabase();

    // 映射type到数据库字段
    const typeMapping = {
      'points': 'total_points',
      'level': 'level',
      'exp': 'exp'
    };
    const orderBy = typeMapping[type] || 'total_points';

    // 获取用户信息
    const user = db.prepare(`
      SELECT
        id,
        username,
        nickname,
        avatar,
        grade,
        level,
        total_points,
        exp
      FROM users
      WHERE id = ?
    `).get(req.userId);

    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    // 获取用户当前类型的值
    const userValue = user[orderBy];

    // 获取全球排名
    const globalRank = db.prepare(`
      SELECT COUNT(*) + 1 as rank
      FROM users
      WHERE (${orderBy} > ? OR (${orderBy} = ? AND id < ?))
    `).get(userValue, userValue, user.id);

    // 获取班级排名
    const classRank = db.prepare(`
      SELECT COUNT(*) + 1 as rank
      FROM users
      WHERE grade = ? AND (${orderBy} > ? OR (${orderBy} = ? AND id < ?))
    `).get(user.grade, userValue, userValue, user.id);

    // 获取本周进步
    const weekProgress = db.prepare(`
      SELECT
        COALESCE(SUM(amount), 0) as week_gain
      FROM points
      WHERE user_id = ? AND DATE(created_at) >= DATE('now', '-7 days')
    `).get(req.userId);

    // 获取上周排名用于对比
    const lastWeekRank = db.prepare(`
      SELECT rank
      FROM daily_rankings
      WHERE user_id = ? AND record_date = DATE('now', '-7 days')
    `).get(req.userId);

    const rankChange = lastWeekRank
      ? lastWeekRank.rank - globalRank.rank
      : 0;

    // 获取宠物信息
    const pet = db.prepare(`
      SELECT p.*, ps.emoji
      FROM pets p
      LEFT JOIN pet_skins ps ON p.skin_id = ps.id
      WHERE p.user_id = ?
    `).get(req.userId);

    res.json({
      user: {
        ...user,
        pet
      },
      positions: {
        global: globalRank.rank,
        class: classRank.rank
      },
      weekProgress: weekProgress.week_gain || 0,
      rankChange,
      rankChangeText: rankChange > 0 ? `上升了 ${rankChange} 名` : rankChange < 0 ? `下降了 ${Math.abs(rankChange)} 名` : '排名不变'
    });
  } catch (error) {
    console.error('获取我的排名错误:', error);
    res.status(500).json({ error: '获取我的排名失败' });
  }
});

// 添加好友
router.post('/add-friend', authenticateToken, async (req, res) => {
  try {
    const { username } = req.body;

    if (!username) {
      return res.status(400).json({ error: '请提供用户名' });
    }

    const db = await getDatabase();

    // 查找目标用户
    const targetUser = db.prepare(`
      SELECT id, username FROM users WHERE username = ?
    `).get(username);

    if (!targetUser) {
      return res.status(404).json({ error: '用户不存在' });
    }

    if (targetUser.id === req.userId) {
      return res.status(400).json({ error: '不能添加自己为好友' });
    }

    // 检查是否已经是好友
    const existing = db.prepare(`
      SELECT * FROM friendships
      WHERE (user_id = ? AND friend_id = ?)
         OR (user_id = ? AND friend_id = ?)
    `).get(req.userId, targetUser.id, targetUser.id, req.userId);

    if (existing) {
      if (existing.status === 'accepted') {
        return res.status(400).json({ error: '已经是好友了' });
      } else {
        return res.status(400).json({ error: '好友申请已发送，请等待对方确认' });
      }
    }

    // 创建好友关系（待确认）
    db.prepare(`
      INSERT INTO friendships (user_id, friend_id, status)
      VALUES (?, ?, 'pending')
    `).run(req.userId, targetUser.id);

    res.json({
      message: '好友申请已发送',
      targetUser: {
        id: targetUser.id,
        username: targetUser.username
      }
    });
  } catch (error) {
    console.error('添加好友错误:', error);
    res.status(500).json({ error: '添加好友失败' });
  }
});

// 接受好友请求
router.post('/accept-friend/:friendId', authenticateToken, async (req, res) => {
  try {
    const { friendId } = req.params;
    const db = await getDatabase();

    // 查找好友请求
    const request = db.prepare(`
      SELECT * FROM friendships
      WHERE user_id = ? AND friend_id = ? AND status = 'pending'
    `).get(friendId, req.userId);

    if (!request) {
      return res.status(404).json({ error: '好友请求不存在' });
    }

    // 更新状态为已接受
    db.prepare(`
      UPDATE friendships
      SET status = 'accepted', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(request.id);

    res.json({ message: '已接受好友请求' });
  } catch (error) {
    console.error('接受好友请求错误:', error);
    res.status(500).json({ error: '接受好友请求失败' });
  }
});

// 获取好友列表
router.get('/friends-list', authenticateToken, async (req, res) => {
  try {
    const { status = 'accepted' } = req.query;
    const db = await getDatabase();

    const friends = db.prepare(`
      SELECT
        f.id as friendship_id,
        f.status,
        f.created_at,
        CASE
          WHEN f.user_id = ? THEN f.friend_id
          ELSE f.user_id
        END as friend_id,
        u.username,
        u.nickname,
        u.avatar,
        u.level,
        u.total_points,
        p.name as pet_name,
        ps.emoji as pet_emoji
      FROM friendships f
      INNER JOIN users u ON (
        CASE
          WHEN f.user_id = ? THEN f.friend_id
          ELSE f.user_id
        END = u.id
      )
      LEFT JOIN pets p ON u.id = p.user_id
      LEFT JOIN pet_skins ps ON p.skin_id = ps.id
      WHERE (f.user_id = ? OR f.friend_id = ?)
        AND f.status = ?
      ORDER BY f.created_at DESC
    `).all(req.userId, req.userId, req.userId, req.userId, status);

    res.json({ friends });
  } catch (error) {
    console.error('获取好友列表错误:', error);
    res.status(500).json({ error: '获取好友列表失败' });
  }
});

// 删除好友
router.delete('/friends/:friendId', authenticateToken, async (req, res) => {
  try {
    const { friendId } = req.params;
    const db = await getDatabase();

    db.prepare(`
      DELETE FROM friendships
      WHERE (user_id = ? AND friend_id = ?)
         OR (user_id = ? AND friend_id = ?)
    `).run(req.userId, friendId, friendId, req.userId);

    res.json({ message: '已删除好友' });
  } catch (error) {
    console.error('删除好友错误:', error);
    res.status(500).json({ error: '删除好友失败' });
  }
});

// 导出生成排行榜函数，供定时任务使用
export { generateDailyRankings };

export default router;
