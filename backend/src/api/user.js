import express from 'express';
import { authenticateToken } from './auth.js';
import { getDatabase } from '../config/database.js';

const router = express.Router();

// 等级经验配置
const LEVEL_CONFIG = {
  1: { exp: 0, title: '学习萌新' },
  2: { exp: 20, title: '学习萌新' },
  3: { exp: 50, title: '学习萌新' },
  4: { exp: 80, title: '学习萌新' },
  5: { exp: 100, title: '知识学徒' },
  10: { exp: 500, title: '学海小将' },
  15: { exp: 1500, title: '智慧勇士' },
  20: { exp: 3000, title: '学霸大师' },
  25: { exp: 6000, title: '超级学霸' },
  30: { exp: 10000, title: '知识传说' }
};

// 获取用户等级信息
router.get('/level', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();
    const user = db.prepare('SELECT level, exp FROM users WHERE id = ?').get(req.userId);

    // 计算当前等级的经验范围
    const currentLevel = user.level;
    const nextLevel = currentLevel + 1;

    const currentLevelExp = LEVEL_CONFIG[currentLevel]?.exp || 0;
    const nextLevelExp = LEVEL_CONFIG[nextLevel]?.exp || (currentLevelExp * 2);

    const expInCurrentLevel = user.exp - currentLevelExp;
    const expNeededForNext = nextLevelExp - currentLevelExp;
    const progress = Math.min(100, (expInCurrentLevel / expNeededForNext) * 100);

    res.json({
      level: user.level,
      exp: user.exp,
      currentLevelExp,
      nextLevelExp,
      expInCurrentLevel,
      expNeededForNext,
      progress: Math.round(progress)
    });
  } catch (error) {
    console.error('获取等级信息错误:', error);
    res.status(500).json({ error: '获取等级信息失败' });
  }
});

// 获取用户资料
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();
    const user = db.prepare(`
      SELECT id, username, nickname, avatar, grade, total_points, level, exp, current_title, created_at
      FROM users WHERE id = ?
    `).get(req.userId);

    const pet = db.prepare(`
      SELECT * FROM pets WHERE user_id = ?
    `).get(req.userId);

    // 获取勋章数量
    const badgeCount = db.prepare(`
      SELECT COUNT(*) as count FROM user_badges WHERE user_id = ?
    `).get(req.userId).count;

    // 获取连续打卡天数
    const lastCheckIn = db.prepare(`
      SELECT consecutive_days FROM check_ins
      WHERE user_id = ? ORDER BY check_in_date DESC LIMIT 1
    `).get(req.userId);

    res.json({
      user: {
        ...user,
        pet,
        badgeCount,
        consecutiveDays: lastCheckIn?.consecutive_days || 0
      }
    });
  } catch (error) {
    console.error('获取用户资料错误:', error);
    res.status(500).json({ error: '获取用户资料失败' });
  }
});

// 更新用户资料
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { nickname, avatar, grade } = req.body;

    const updates = [];
    const values = [];

    if (nickname) {
      updates.push('nickname = ?');
      values.push(nickname);
    }
    if (avatar) {
      updates.push('avatar = ?');
      values.push(avatar);
    }
    if (grade !== undefined) {
      updates.push('grade = ?');
      values.push(grade);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: '没有要更新的内容' });
    }

    values.push(req.userId);

    const db = await getDatabase();
    db.prepare(`
      UPDATE users
      SET ${updates.join(', ')}
      WHERE id = ?
    `).run(...values);

    res.json({ message: '资料更新成功' });
  } catch (error) {
    console.error('更新用户资料错误:', error);
    res.status(500).json({ error: '更新资料失败' });
  }
});

// 每日打卡
router.post('/check-in', authenticateToken, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const db = await getDatabase();

    // 检查今天是否已打卡
    const existing = db.prepare(`
      SELECT * FROM check_ins
      WHERE user_id = ? AND check_in_date = ?
    `).get(req.userId, today);

    if (existing) {
      return res.status(400).json({ error: '今天已经打卡过了哦~' });
    }

    // 获取上次的打卡记录
    const lastCheckIn = db.prepare(`
      SELECT * FROM check_ins
      WHERE user_id = ? ORDER BY check_in_date DESC LIMIT 1
    `).get(req.userId);

    // 计算连续天数
    let consecutiveDays = 1;
    if (lastCheckIn) {
      const lastDate = new Date(lastCheckIn.check_in_date);
      const todayDate = new Date(today);
      const diffDays = Math.floor((todayDate - lastDate) / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        consecutiveDays = lastCheckIn.consecutive_days + 1;
      }
    }

    // 计算奖励积分
    let bonusPoints = 10; // 基础积分
    if (consecutiveDays >= 3) bonusPoints += 40;
    if (consecutiveDays >= 7) bonusPoints += 50;
    if (consecutiveDays >= 30) bonusPoints += 300;

    // 创建打卡记录
    db.prepare(`
      INSERT INTO check_ins (user_id, check_in_date, consecutive_days, bonus_points)
      VALUES (?, ?, ?, ?)
    `).run(req.userId, today, consecutiveDays, bonusPoints);

    // 更新用户积分
    db.prepare(`
      UPDATE users
      SET total_points = total_points + ?
      WHERE id = ?
    `).run(bonusPoints, req.userId);

    // 记录积分
    db.prepare(`
      INSERT INTO points (user_id, amount, reason)
      VALUES (?, ?, ?)
    `).run(req.userId, bonusPoints, `每日打卡 - 连续${consecutiveDays}天`);

    // 检查是否获得勋章
    const earnedBadges = [];
    const badgeChecks = [
      { days: 3, condition: 'consecutive_days' },
      { days: 7, condition: 'consecutive_days' },
      { days: 30, condition: 'consecutive_days' }
    ];

    for (const check of badgeChecks) {
      if (consecutiveDays >= check.days) {
        const badge = db.prepare(`
          SELECT id FROM badges WHERE condition_type = ? AND condition_value = ?
        `).get(check.condition, check.days);

        if (badge) {
          const hasBadge = db.prepare(`
            SELECT * FROM user_badges WHERE user_id = ? AND badge_id = ?
          `).get(req.userId, badge.id);

          if (!hasBadge) {
            db.prepare(`
              INSERT INTO user_badges (user_id, badge_id)
              VALUES (?, ?)
            `).run(req.userId, badge.id);

            earnedBadges.push(badge.id);
          }
        }
      }
    }

    res.json({
      message: consecutiveDays > 1 ? `打卡成功！连续${consecutiveDays}天！🔥` : '打卡成功！',
      consecutiveDays,
      bonusPoints,
      earnedBadges
    });
  } catch (error) {
    console.error('打卡错误:', error);
    res.status(500).json({ error: '打卡失败' });
  }
});

// 获取学习统计
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();
    // 今日学习统计
    const today = new Date().toISOString().split('T')[0];
    const todayStats = db.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN correct = 1 THEN 1 ELSE 0 END) as correct,
        SUM(time_spent) as totalTime
      FROM study_records
      WHERE user_id = ? AND DATE(created_at) = ?
    `).get(req.userId, today);

    // 本周学习统计
    const weekStats = db.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN correct = 1 THEN 1 ELSE 0 END) as correct,
        SUM(time_spent) as totalTime
      FROM study_records
      WHERE user_id = ? AND DATE(created_at) >= DATE('now', '-7 days')
    `).get(req.userId);

    // 总体统计
    const totalStats = db.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN correct = 1 THEN 1 ELSE 0 END) as correct,
        SUM(time_spent) as totalTime
      FROM study_records
      WHERE user_id = ?
    `).get(req.userId);

    // 各科统计
    const subjectStats = db.prepare(`
      SELECT
        subject,
        COUNT(*) as count,
        SUM(CASE WHEN correct = 1 THEN 1 ELSE 0 END) as correct
      FROM study_records
      WHERE user_id = ?
      GROUP BY subject
    `).all(req.userId);

    res.json({
      today: {
        count: todayStats.total || 0,
        correct: todayStats.correct || 0,
        accuracy: todayStats.total ? Math.round((todayStats.correct / todayStats.total) * 100) : 0,
        time: todayStats.totalTime || 0
      },
      week: {
        count: weekStats.total || 0,
        correct: weekStats.correct || 0,
        accuracy: weekStats.total ? Math.round((weekStats.correct / weekStats.total) * 100) : 0,
        time: weekStats.totalTime || 0
      },
      total: {
        count: totalStats.total || 0,
        correct: totalStats.correct || 0,
        accuracy: totalStats.total ? Math.round((totalStats.correct / totalStats.total) * 100) : 0,
        time: totalStats.totalTime || 0
      },
      subjects: subjectStats
    });
  } catch (error) {
    console.error('获取学习统计错误:', error);
    res.status(500).json({ error: '获取学习统计失败' });
  }
});

// 获取学习统计（用于个人中心）
router.get('/study-stats', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();
    
    const totalStats = db.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN correct = 1 THEN 1 ELSE 0 END) as correct
      FROM study_records
      WHERE user_id = ?
    `).get(req.userId);

    res.json({
      totalRecords: totalStats.total || 0,
      correctRecords: totalStats.correct || 0,
      accuracy: totalStats.total ? Math.round((totalStats.correct / totalStats.total) * 100) : 0
    });
  } catch (error) {
    console.error('获取学习统计错误:', error);
    res.status(500).json({ error: '获取学习统计失败' });
  }
});

// 获取最近学习记录
router.get('/recent-records', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();
    
    const records = db.prepare(`
      SELECT
        id,
        subject,
        question_type as type,
        score,
        created_at
      FROM study_records
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 10
    `).all(req.userId);

    res.json({ records: records || [] });
  } catch (error) {
    console.error('获取学习记录错误:', error);
    res.status(500).json({ error: '获取学习记录失败' });
  }
});

export default router;
