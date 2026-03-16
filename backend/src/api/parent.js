import express from 'express';
import { authenticateToken } from './auth.js';
import { getDatabase } from '../config/database.js';

const router = express.Router();

// 中间件：验证家长权限（必须是孩子的关联家长）
async function verifyParentAccess(req, res, next) {
  try {
    const { childId } = req.params;
    const db = await getDatabase();

    // 检查关联关系
    const relation = db.prepare(`
      SELECT * FROM parent_child_relations
      WHERE parent_id = ? AND child_id = ?
    `).get(req.userId, childId);

    if (!relation) {
      return res.status(403).json({ error: '无权访问该孩子的数据' });
    }

    req.childId = childId;
    next();
  } catch (error) {
    console.error('家长权限验证错误:', error);
    res.status(500).json({ error: '权限验证失败' });
  }
}

// 获取家长端看板数据
router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();

    // 获取该家长关联的所有孩子
    const children = db.prepare(`
      SELECT u.id, u.username, u.nickname, u.avatar, u.grade, u.level, u.total_points
      FROM users u
      INNER JOIN parent_child_relations pcr ON u.id = pcr.child_id
      WHERE pcr.parent_id = ?
    `).all(req.userId);

    if (children.length === 0) {
      return res.json({
        children: [],
        message: '还没有关联孩子账号'
      });
    }

    // 获取每个孩子的今日统计
    const today = new Date().toISOString().split('T')[0];
    const childrenWithStats = await Promise.all(
      children.map(async (child) => {
        const todayStats = db.prepare(`
          SELECT
            study_time,
            question_count,
            correct_count,
            accuracy
          FROM daily_stats
          WHERE user_id = ? AND date = ?
        `).get(child.id, today);

        // 获取宠物信息
        const pet = db.prepare(`
          SELECT * FROM pets WHERE user_id = ?
        `).get(child.id);

        return {
          ...child,
          pet,
          todayStats: todayStats || {
            study_time: 0,
            question_count: 0,
            correct_count: 0,
            accuracy: 0
          }
        };
      })
    );

    // 获取本周整体统计
    const weekStats = db.prepare(`
      SELECT
        SUM(study_time) as total_study_time,
        SUM(question_count) as total_questions,
        SUM(correct_count) as total_correct,
        AVG(accuracy) as avg_accuracy
      FROM daily_stats
      WHERE user_id IN (${children.map(() => '?').join(',')})
        AND date >= DATE('now', '-7 days')
    `).get(...children.map(c => c.id));

    res.json({
      children: childrenWithStats,
      weekSummary: {
        totalStudyTime: weekStats.total_study_time || 0,
        totalQuestions: weekStats.total_questions || 0,
        totalCorrect: weekStats.total_correct || 0,
        avgAccuracy: weekStats.avg_accuracy || 0
      }
    });
  } catch (error) {
    console.error('获取看板数据错误:', error);
    res.status(500).json({ error: '获取看板数据失败' });
  }
});

// 获取指定日期的统计数据
router.get('/daily-stats/:childId/:date', authenticateToken, verifyParentAccess, async (req, res) => {
  try {
    const { date } = req.params;
    const db = await getDatabase();

    const stats = db.prepare(`
      SELECT
        study_time,
        question_count,
        correct_count,
        accuracy,
        chinese_time,
        math_time,
        english_time
      FROM daily_stats
      WHERE user_id = ? AND date = ?
    `).get(req.childId, date);

    // 获取详细学习记录
    const records = db.prepare(`
      SELECT
        subject,
        question_type,
        is_correct,
        time_spent,
        created_at
      FROM detailed_learning_records
      WHERE user_id = ? AND DATE(created_at) = ?
      ORDER BY created_at DESC
      LIMIT 50
    `).all(req.childId, date);

    res.json({
      date,
      stats: stats || {
        study_time: 0,
        question_count: 0,
        correct_count: 0,
        accuracy: 0,
        chinese_time: 0,
        math_time: 0,
        english_time: 0
      },
      records
    });
  } catch (error) {
    console.error('获取每日统计错误:', error);
    res.status(500).json({ error: '获取每日统计失败' });
  }
});

// 获取学习记录
router.get('/learning-records/:childId', authenticateToken, verifyParentAccess, async (req, res) => {
  try {
    const { startDate, endDate, subject, limit = 50 } = req.query;
    const db = await getDatabase();

    let query = `
      SELECT
        subject,
        question_type,
        question_content,
        is_correct,
        time_spent,
        created_at
      FROM detailed_learning_records
      WHERE user_id = ?
    `;
    const params = [req.childId];

    if (startDate) {
      query += ` AND DATE(created_at) >= ?`;
      params.push(startDate);
    }
    if (endDate) {
      query += ` AND DATE(created_at) <= ?`;
      params.push(endDate);
    }
    if (subject) {
      query += ` AND subject = ?`;
      params.push(subject);
    }

    query += ` ORDER BY created_at DESC LIMIT ?`;
    params.push(parseInt(limit));

    const records = db.prepare(query).all(...params);

    // 统计数据
    const stats = db.prepare(`
      SELECT
        subject,
        COUNT(*) as total,
        SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) as correct,
        SUM(time_spent) as total_time
      FROM detailed_learning_records
      WHERE user_id = ?
      GROUP BY subject
    `).all(req.childId);

    res.json({
      records,
      summary: stats
    });
  } catch (error) {
    console.error('获取学习记录错误:', error);
    res.status(500).json({ error: '获取学习记录失败' });
  }
});

// 获取周报数据
router.get('/weekly-report/:childId', authenticateToken, verifyParentAccess, async (req, res) => {
  try {
    const { weekStart } = req.query;
    const db = await getDatabase();

    // 默认为本周一
    const today = new Date();
    const dayOfWeek = today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    const weekStartDate = weekStart || monday.toISOString().split('T')[0];

    // 获取本周每日统计
    const dailyStats = db.prepare(`
      SELECT
        date,
        study_time,
        question_count,
        correct_count,
        accuracy
      FROM daily_stats
      WHERE user_id = ? AND date >= ? AND date < DATE(?, '+7 days')
      ORDER BY date
    `).all(req.childId, weekStartDate, weekStartDate);

    // 本周总结
    const weekSummary = db.prepare(`
      SELECT
        SUM(study_time) as total_study_time,
        SUM(question_count) as total_questions,
        SUM(correct_count) as total_correct,
        AVG(accuracy) as avg_accuracy
      FROM daily_stats
      WHERE user_id = ? AND date >= ? AND date < DATE(?, '+7 days')
    `).get(req.childId, weekStartDate, weekStartDate);

    // 各科学习时间分布
    const subjectDistribution = db.prepare(`
      SELECT
        SUM(chinese_time) as chinese,
        SUM(math_time) as math,
        SUM(english_time) as english
      FROM daily_stats
      WHERE user_id = ? AND date >= ? AND date < DATE(?, '+7 days')
    `).get(req.childId, weekStartDate, weekStartDate);

    // 获取本周的学习目标完成情况
    const goals = db.prepare(`
      SELECT
        goal_type,
        target_value,
        current_value,
        status
      FROM learning_goals
      WHERE user_id = ? AND period = 'weekly' AND status = 'active'
    `).all(req.childId);

    res.json({
      weekStart: weekStartDate,
      dailyStats: dailyStats || [],
      summary: {
        totalStudyTime: weekSummary.total_study_time || 0,
        totalQuestions: weekSummary.total_questions || 0,
        totalCorrect: weekSummary.total_correct || 0,
        avgAccuracy: Math.round(weekSummary.avg_accuracy || 0)
      },
      subjectDistribution: {
        chinese: subjectDistribution.chinese || 0,
        math: subjectDistribution.math || 0,
        english: subjectDistribution.english || 0
      },
      goals: goals || []
    });
  } catch (error) {
    console.error('获取周报数据错误:', error);
    res.status(500).json({ error: '获取周报数据失败' });
  }
});

// 获取知识点掌握度（雷达图数据）
router.get('/knowledge-mastery/:childId', authenticateToken, verifyParentAccess, async (req, res) => {
  try {
    const { subject } = req.query;
    const db = await getDatabase();

    let query = `
      SELECT
        subject,
        knowledge_point,
        mastery_level,
        total_attempts,
        correct_attempts,
        ROUND(correct_attempts * 100.0 / total_attempts, 2) as accuracy
      FROM knowledge_mastery
      WHERE user_id = ?
    `;
    const params = [req.childId];

    if (subject) {
      query += ` AND subject = ?`;
      params.push(subject);
    }

    query += ` ORDER BY subject, mastery_level DESC`;

    const mastery = db.prepare(query).all(...params);

    // 按科目分组
    const bySubject = {};
    mastery.forEach(item => {
      if (!bySubject[item.subject]) {
        bySubject[item.subject] = [];
      }
      bySubject[item.subject].push({
        point: item.knowledge_point,
        level: item.mastery_level,
        accuracy: item.accuracy,
        attempts: item.total_attempts
      });
    });

    res.json({
      mastery,
      bySubject,
      summary: {
        totalPoints: mastery.length,
        mastered: mastery.filter(m => m.mastery_level >= 80).length,
        learning: mastery.filter(m => m.mastery_level >= 50 && m.mastery_level < 80).length,
        needPractice: mastery.filter(m => m.mastery_level < 50).length
      }
    });
  } catch (error) {
    console.error('获取知识点掌握度错误:', error);
    res.status(500).json({ error: '获取知识点掌握度失败' });
  }
});

// 设置学习目标
router.post('/set-goal/:childId', authenticateToken, verifyParentAccess, async (req, res) => {
  try {
    const { goalType, targetValue, period } = req.body;
    const db = await getDatabase();

    // 验证参数
    if (!goalType || !targetValue || !period) {
      return res.status(400).json({ error: '缺少必要参数' });
    }

    const validGoalTypes = ['study_time', 'question_count', 'accuracy'];
    const validPeriods = ['daily', 'weekly', 'monthly'];

    if (!validGoalTypes.includes(goalType)) {
      return res.status(400).json({ error: '无效的目标类型' });
    }

    if (!validPeriods.includes(period)) {
      return res.status(400).json({ error: '无效的周期' });
    }

    // 检查是否已有相同类型和周期的目标
    const existing = db.prepare(`
      SELECT * FROM learning_goals
      WHERE user_id = ? AND goal_type = ? AND period = ? AND status = 'active'
    `).get(req.childId, goalType, period);

    if (existing) {
      // 更新现有目标
      db.prepare(`
        UPDATE learning_goals
        SET target_value = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(targetValue, existing.id);
    } else {
      // 创建新目标
      db.prepare(`
        INSERT INTO learning_goals (user_id, goal_type, target_value, period, created_by)
        VALUES (?, ?, ?, ?, ?)
      `).run(req.childId, goalType, targetValue, period, req.userId);
    }

    res.json({
      message: '学习目标设置成功',
      goal: {
        goalType,
        targetValue,
        period
      }
    });
  } catch (error) {
    console.error('设置学习目标错误:', error);
    res.status(500).json({ error: '设置学习目标失败' });
  }
});

// 获取AI学习建议
router.get('/ai-suggestions/:childId', authenticateToken, verifyParentAccess, async (req, res) => {
  try {
    const db = await getDatabase();

    const suggestions = db.prepare(`
      SELECT
        id,
        suggestion_type,
        content,
        priority,
        is_read,
        created_at
      FROM ai_suggestions
      WHERE user_id = ? AND is_dismissed = 0
        AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)
      ORDER BY priority DESC, created_at DESC
      LIMIT 10
    `).all(req.childId);

    res.json({
      suggestions: suggestions || [],
      unreadCount: suggestions.filter(s => !s.is_read).length
    });
  } catch (error) {
    console.error('获取AI建议错误:', error);
    res.status(500).json({ error: '获取AI建议失败' });
  }
});

// 标记建议为已读
router.put('/ai-suggestions/:suggestionId/read', authenticateToken, async (req, res) => {
  try {
    const { suggestionId } = req.params;
    const db = await getDatabase();

    // 验证建议是否属于该家长的孩子
    const suggestion = db.prepare(`
      SELECT ai.* FROM ai_suggestions ai
      INNER JOIN parent_child_relations pcr ON ai.user_id = pcr.child_id
      WHERE ai.id = ? AND pcr.parent_id = ?
    `).get(suggestionId, req.userId);

    if (!suggestion) {
      return res.status(404).json({ error: '建议不存在或无权访问' });
    }

    db.prepare(`
      UPDATE ai_suggestions
      SET is_read = 1
      WHERE id = ?
    `).run(suggestionId);

    res.json({ message: '标记成功' });
  } catch (error) {
    console.error('标记建议错误:', error);
    res.status(500).json({ error: '标记建议失败' });
  }
});

// 添加家长-孩子关联
router.post('/link-child', authenticateToken, async (req, res) => {
  try {
    const { childUsername, relationType = 'parent' } = req.body;

    if (!childUsername) {
      return res.status(400).json({ error: '请提供孩子账号' });
    }

    const db = await getDatabase();

    // 查找孩子账号
    const child = db.prepare(`
      SELECT id, username FROM users WHERE username = ?
    `).get(childUsername);

    if (!child) {
      return res.status(404).json({ error: '孩子账号不存在' });
    }

    // 检查是否已关联
    const existing = db.prepare(`
      SELECT * FROM parent_child_relations
      WHERE parent_id = ? AND child_id = ?
    `).get(req.userId, child.id);

    if (existing) {
      return res.status(400).json({ error: '已经关联过该孩子账号' });
    }

    // 创建关联
    db.prepare(`
      INSERT INTO parent_child_relations (parent_id, child_id, relation_type)
      VALUES (?, ?, ?)
    `).run(req.userId, child.id, relationType);

    res.json({
      message: '关联成功',
      child: {
        id: child.id,
        username: child.username
      }
    });
  } catch (error) {
    console.error('关联孩子账号错误:', error);
    res.status(500).json({ error: '关联失败' });
  }
});

// 获取关联的孩子列表
router.get('/children', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();

    const children = db.prepare(`
      SELECT
        u.id,
        u.username,
        u.nickname,
        u.avatar,
        u.grade,
        u.level,
        pcr.relation_type,
        pcr.created_at as linked_at
      FROM users u
      INNER JOIN parent_child_relations pcr ON u.id = pcr.child_id
      WHERE pcr.parent_id = ?
      ORDER BY pcr.created_at DESC
    `).all(req.userId);

    res.json({ children });
  } catch (error) {
    console.error('获取孩子列表错误:', error);
    res.status(500).json({ error: '获取孩子列表失败' });
  }
});

// 取消关联
router.delete('/unlink-child/:childId', authenticateToken, async (req, res) => {
  try {
    const { childId } = req.params;
    const db = await getDatabase();

    db.prepare(`
      DELETE FROM parent_child_relations
      WHERE parent_id = ? AND child_id = ?
    `).run(req.userId, childId);

    res.json({ message: '取消关联成功' });
  } catch (error) {
    console.error('取消关联错误:', error);
    res.status(500).json({ error: '取消关联失败' });
  }
});

export default router;
