import express from 'express';
import { authenticateToken } from './auth.js';
import { getDatabase } from '../config/database.js';

const router = express.Router();

// 每周挑战配置
const CHALLENGE_TEMPLATES = [
  { type: 'math_calc', name: '口算达人', description: '完成20道口算题', target: 20, reward: 50, title: null },
  { type: 'math_word', name: '应用题高手', description: '完成5道应用题', target: 5, reward: 50, title: null },
  { type: 'word_learn', name: '单词收集者', description: '学习10个新单词', target: 10, reward: 50, title: null },
  { type: 'poem_learn', name: '古诗背诵', description: '背诵3首古诗', target: 3, reward: 50, title: null },
  { type: 'perfect_score', name: '满分挑战', description: '获得3次满分', target: 3, reward: 100, title: '完美主义者' },
  { type: 'study_time', name: '学习时长', description: '学习达到30分钟', target: 30, reward: 50, title: null }
];

// 获取本周挑战
router.get('/weekly', authenticateToken, async (req, res) => {
  try {
    // 获取本周一的日期
    const now = new Date();
    const dayOfWeek = now.getDay();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    weekStart.setHours(0, 0, 0, 0);
    const weekStartDate = weekStart.toISOString().split('T')[0];

    const db = await getDatabase();

    // 检查是否已生成本周挑战
    let challenges = db.prepare(`
      SELECT * FROM weekly_challenges
      WHERE week_start = ?
    `).all(weekStartDate);

    // 如果没有，生成新的
    if (challenges.length === 0) {
      // 随机选择5个挑战
      const shuffled = [...CHALLENGE_TEMPLATES].sort(() => Math.random() - 0.5).slice(0, 5);

      for (const template of shuffled) {
        const result = db.prepare(`
          INSERT INTO weekly_challenges (week_start, challenge_type, target_value, points_reward, title_reward)
          VALUES (?, ?, ?, ?, ?)
        `).run(weekStartDate, template.type, template.target, template.reward, template.title);

        challenges.push({
          id: result.lastInsertRowid,
          week_start: weekStartDate,
          challenge_type: template.type,
          target_value: template.target,
          points_reward: template.reward,
          title_reward: template.title
        });
      }
    }

    // 获取用户进度
    const challengesWithProgress = await Promise.all(challenges.map(async (challenge) => {
      const progress = db.prepare(`
        SELECT * FROM user_challenge_progress
        WHERE user_id = ? AND challenge_id = ?
      `).get(req.userId, challenge.id);

      // 计算当前值
      let currentValue = 0;
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      const weekEndDate = weekEnd.toISOString().split('T')[0];

      switch (challenge.challenge_type) {
        case 'math_calc':
          currentValue = db.prepare(`
            SELECT COUNT(*) as count FROM study_records
            WHERE user_id = ? AND subject = 'math' AND type = 'calculation'
            AND DATE(created_at) >= ? AND DATE(created_at) <= ?
          `).get(req.userId, weekStartDate, weekEndDate)?.count || 0;
          break;
        case 'math_word':
          currentValue = db.prepare(`
            SELECT COUNT(*) as count FROM study_records
            WHERE user_id = ? AND subject = 'math' AND type = 'word_problem'
            AND DATE(created_at) >= ? AND DATE(created_at) <= ?
          `).get(req.userId, weekStartDate, weekEndDate)?.count || 0;
          break;
        case 'word_learn':
          currentValue = db.prepare(`
            SELECT COUNT(DISTINCT content_id) as count FROM study_records
            WHERE user_id = ? AND subject = 'english' AND type = 'word'
            AND DATE(created_at) >= ? AND DATE(created_at) <= ?
          `).get(req.userId, weekStartDate, weekEndDate)?.count || 0;
          break;
        case 'poem_learn':
          currentValue = db.prepare(`
            SELECT COUNT(DISTINCT content_id) as count FROM study_records
            WHERE user_id = ? AND subject = 'chinese' AND type = 'poem' AND correct = 1
            AND DATE(created_at) >= ? AND DATE(created_at) <= ?
          `).get(req.userId, weekStartDate, weekEndDate)?.count || 0;
          break;
        case 'perfect_score':
          currentValue = db.prepare(`
            SELECT COUNT(*) as count FROM study_records
            WHERE user_id = ? AND score = 100
            AND DATE(created_at) >= ? AND DATE(created_at) <= ?
          `).get(req.userId, weekStartDate, weekEndDate)?.count || 0;
          break;
        case 'study_time':
          currentValue = Math.floor((db.prepare(`
            SELECT SUM(time_spent) as total FROM study_records
            WHERE user_id = ?
            AND DATE(created_at) >= ? AND DATE(created_at) <= ?
          `).get(req.userId, weekStartDate, weekEndDate)?.total || 0) / 60);
          break;
      }

      // 更新进度
      if (progress) {
        db.prepare(`
          UPDATE user_challenge_progress
          SET current_value = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(currentValue, progress.id);
      } else {
        db.prepare(`
          INSERT INTO user_challenge_progress (user_id, challenge_id, current_value)
          VALUES (?, ?, ?)
        `).run(req.userId, challenge.id, currentValue);
      }

      // 获取挑战模板信息
      const template = CHALLENGE_TEMPLATES.find(t => t.type === challenge.challenge_type);

      return {
        ...challenge,
        name: template?.name || challenge.challenge_type,
        description: template?.description || '',
        current: currentValue,
        target: challenge.target_value,
        reward: challenge.points_reward,
        titleReward: challenge.title_reward,
        completed: currentValue >= challenge.target_value,
        progress: Math.min(100, Math.round((currentValue / challenge.target_value) * 100))
      };
    }));

    res.json({ challenges: challengesWithProgress });
  } catch (error) {
    console.error('获取本周挑战错误:', error);
    res.status(500).json({ error: '获取本周挑战失败' });
  }
});

// 完成挑战
router.post('/complete', authenticateToken, async (req, res) => {
  try {
    const { challengeId } = req.body;
    const db = await getDatabase();

    // 获取挑战信息
    const challenge = db.prepare(`
      SELECT * FROM weekly_challenges WHERE id = ?
    `).get(challengeId);

    if (!challenge) {
      return res.status(404).json({ error: '挑战不存在' });
    }

    // 获取用户进度
    const progress = db.prepare(`
      SELECT * FROM user_challenge_progress
      WHERE user_id = ? AND challenge_id = ?
    `).get(req.userId, challengeId);

    if (!progress || progress.current_value < challenge.target_value) {
      return res.status(400).json({ error: '挑战未完成' });
    }

    if (progress.completed) {
      return res.status(400).json({ error: '挑战已完成' });
    }

    // 标记为完成
    db.prepare(`
      UPDATE user_challenge_progress
      SET completed = 1
      WHERE id = ?
    `).run(progress.id);

    // 发放奖励
    db.prepare(`
      UPDATE users
      SET total_points = total_points + ?
      WHERE id = ?
    `).run(challenge.points_reward, req.userId);

    db.prepare(`
      INSERT INTO points (user_id, amount, reason)
      VALUES (?, ?, ?)
    `).run(req.userId, challenge.points_reward, `完成挑战：${challenge.challenge_type}`);

    // 如果有称号奖励
    let titleReward = null;
    if (challenge.title_reward) {
      // 检查是否已有该称号
      const hasTitle = db.prepare(`
        SELECT * FROM titles WHERE name = ?
      `).get(challenge.title_reward);

      if (hasTitle) {
        titleReward = hasTitle;
      }
    }

    res.json({
      message: '挑战完成！获得奖励！',
      reward: challenge.points_reward,
      titleReward
    });
  } catch (error) {
    console.error('完成挑战错误:', error);
    res.status(500).json({ error: '完成挑战失败' });
  }
});

export default router;
