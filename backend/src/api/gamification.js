import express from 'express';
import { authenticateToken } from './auth.js';
import { getDatabase } from '../config/database.js';

const router = express.Router();

// 获取所有勋章
router.get('/badges', async (req, res) => {
  try {
    const db = await getDatabase();
    const badges = db.prepare('SELECT * FROM badges ORDER BY rarity DESC, id').all();
    res.json({ badges });
  } catch (error) {
    console.error('获取勋章列表错误:', error);
    res.status(500).json({ error: '获取勋章列表失败' });
  }
});

// 获取我的勋章
router.get('/my-badges', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();
    const myBadges = db.prepare(`
      SELECT b.*, ub.earned_at
      FROM badges b
      INNER JOIN user_badges ub ON b.id = ub.badge_id
      WHERE ub.user_id = ?
      ORDER BY ub.earned_at DESC
    `).all(req.userId);

    // 获取所有勋章以便对比
    const allBadges = db.prepare('SELECT * FROM badges').all();
    const earnedIds = myBadges.map(b => b.id);

    const lockedBadges = allBadges.filter(b => !earnedIds.includes(b.id));

    res.json({
      earned: myBadges,
      locked: lockedBadges
    });
  } catch (error) {
    console.error('获取我的勋章错误:', error);
    res.status(500).json({ error: '获取我的勋章失败' });
  }
});

// 获取积分记录
router.get('/points', authenticateToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const offset = parseInt(req.query.offset) || 0;

    const db = await getDatabase();
    const points = db.prepare(`
      SELECT * FROM points
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `).all(req.userId, limit, offset);

    const total = db.prepare(`
      SELECT COUNT(*) as count FROM points WHERE user_id = ?
    `).get(req.userId).count;

    res.json({ points, total });
  } catch (error) {
    console.error('获取积分记录错误:', error);
    res.status(500).json({ error: '获取积分记录失败' });
  }
});

// 获取排行榜
router.get('/rankings', async (req, res) => {
  try {
    const type = req.query.type || 'points'; // points, level, badges, poems, words
    const limit = parseInt(req.query.limit) || 50;

    let query = '';
    switch (type) {
      case 'points':
        query = `
          SELECT id, username, nickname, avatar, level, total_points as score
          FROM users
          ORDER BY total_points DESC
          LIMIT ?
        `;
        break;
      case 'level':
        query = `
          SELECT id, username, nickname, avatar, level, exp as score
          FROM users
          ORDER BY level DESC, exp DESC
          LIMIT ?
        `;
        break;
      case 'badges':
        query = `
          SELECT u.id, u.username, u.nickname, u.avatar, u.level, COUNT(ub.id) as score
          FROM users u
          LEFT JOIN user_badges ub ON u.id = ub.user_id
          GROUP BY u.id
          ORDER BY score DESC
          LIMIT ?
        `;
        break;
      default:
        return res.status(400).json({ error: '无效的排行榜类型' });
    }

    const db = await getDatabase();
    const rankings = db.prepare(query).all(limit);

    // 添加排名
    const rankingsWithRank = rankings.map((r, index) => ({
      ...r,
      rank: index + 1
    }));

    res.json({ rankings: rankingsWithRank, type });
  } catch (error) {
    console.error('获取排行榜错误:', error);
    res.status(500).json({ error: '获取排行榜失败' });
  }
});

// 获取用户在排行榜中的位置
router.get('/my-ranking', authenticateToken, async (req, res) => {
  try {
    const type = req.query.type || 'points';

    let query = '';
    switch (type) {
      case 'points':
        query = `
          SELECT COUNT(*) + 1 as rank
          FROM users
          WHERE total_points > (SELECT total_points FROM users WHERE id = ?)
        `;
        break;
      case 'level':
        query = `
          SELECT COUNT(*) + 1 as rank
          FROM users
          WHERE level > (SELECT level FROM users WHERE id = ?)
             OR (level = (SELECT level FROM users WHERE id = ?) AND exp > (SELECT exp FROM users WHERE id = ?))
        `;
        break;
      case 'badges':
        query = `
          SELECT COUNT(*) + 1 as rank
          FROM users u
          LEFT JOIN user_badges ub ON u.id = ub.user_id
          GROUP BY u.id
          HAVING COUNT(ub.id) > (SELECT COUNT(*) FROM user_badges WHERE user_id = ?)
        `;
        break;
    }

    const db = await getDatabase();
    const result = db.prepare(query).get(req.userId, req.userId, req.userId);

    // 获取附近的人
    const userRank = result.rank;
    const start = Math.max(1, userRank - 2);
    const end = userRank + 2;

    let rankingsQuery = '';
    switch (type) {
      case 'points':
        rankingsQuery = `
          SELECT id, username, nickname, avatar, level, total_points as score
          FROM users
          ORDER BY total_points DESC
        `;
        break;
      case 'level':
        rankingsQuery = `
          SELECT id, username, nickname, avatar, level, exp as score
          FROM users
          ORDER BY level DESC, exp DESC
        `;
        break;
    }

    const nearbyUsers = db.prepare(`${rankingsQuery} LIMIT ? OFFSET ?`).all(
      end - start + 1,
      start - 1
    );

    const nearbyWithRank = nearbyUsers.map((r, index) => ({
      ...r,
      rank: start + index
    }));

    res.json({
      myRank: userRank,
      nearby: nearbyWithRank
    });
  } catch (error) {
    console.error('获取我的排名错误:', error);
    res.status(500).json({ error: '获取我的排名失败' });
  }
});

export default router;
