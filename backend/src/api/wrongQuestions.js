import express from 'express';
import { authenticateToken } from './auth.js';
import { getDatabase } from '../config/database.js';

const router = express.Router();

/**
 * 获取错题列表
 * GET /api/v1/wrong-questions
 * 查询参数：
 *   - subject: 科目 (chinese/math/english/all)
 *   - mastered: 是否已掌握 (0/1/all)
 *   - page: 页码
 *   - limit: 每页数量
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const {
      subject = 'all',
      mastered = '0',
      page = 1,
      limit = 20
    } = req.query;

    const db = await getDatabase();
    let query = 'SELECT * FROM wrong_questions WHERE user_id = ?';
    const params = [req.userId];

    // 科目筛选
    if (subject !== 'all') {
      query += ' AND subject = ?';
      params.push(subject);
    }

    // 掌握状态筛选
    if (mastered !== 'all') {
      query += ' AND mastered = ?';
      params.push(mastered);
    }

    // 获取总数
    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*) as count');
    const { count } = db.prepare(countQuery).get(...params);

    // 分页和排序
    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const wrongQuestions = db.prepare(query).all(...params);

    // 解析 question_data JSON
    const questions = wrongQuestions.map(q => ({
      ...q,
      question_data: JSON.parse(q.question_data),
      mastered: Boolean(q.mastered)
    }));

    res.json({
      questions,
      total: count,
      page: parseInt(page),
      pageSize: parseInt(limit)
    });
  } catch (error) {
    console.error('获取错题列表错误:', error);
    res.status(500).json({ error: '获取错题列表失败' });
  }
});

/**
 * 获取错题统计
 * GET /api/v1/wrong-questions/stats/summary
 */
router.get('/stats/summary', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();

    // 总错题数
    const totalResult = db.prepare(
      'SELECT COUNT(*) as count FROM wrong_questions WHERE user_id = ?'
    ).get(req.userId);

    // 未掌握的错题数
    const unmasteredResult = db.prepare(
      'SELECT COUNT(*) as count FROM wrong_questions WHERE user_id = ? AND mastered = 0'
    ).get(req.userId);

    // 已掌握的错题数
    const masteredResult = db.prepare(
      'SELECT COUNT(*) as count FROM wrong_questions WHERE user_id = ? AND mastered = 1'
    ).get(req.userId);

    // 按科目统计
    const bySubject = db.prepare(`
      SELECT
        subject,
        COUNT(*) as total,
        SUM(CASE WHEN mastered = 0 THEN 1 ELSE 0 END) as unmastered,
        SUM(CASE WHEN mastered = 1 THEN 1 ELSE 0 END) as mastered_count
      FROM wrong_questions
      WHERE user_id = ?
      GROUP BY subject
    `).all(req.userId);

    // 最近7天的错题趋势
    const trend = db.prepare(`
      SELECT
        DATE(created_at) as date,
        COUNT(*) as count
      FROM wrong_questions
      WHERE user_id = ? AND created_at >= date('now', '-7 days')
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `).all(req.userId);

    res.json({
      total: totalResult.count,
      unmastered: unmasteredResult.count,
      mastered: masteredResult.count,
      bySubject,
      trend
    });
  } catch (error) {
    console.error('获取错题统计错误:', error);
    res.status(500).json({ error: '获取错题统计失败' });
  }
});

/**
 * 获取今日推荐复习的错题（基于艾宾浩斯遗忘曲线）
 * GET /api/v1/wrong-questions/review/today
 */
router.get('/review/today', authenticateToken, async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const db = await getDatabase();

    // 获取需要复习的错题
    // 根据错误次数和上次复习时间计算
    const questions = db.prepare(`
      SELECT * FROM wrong_questions
      WHERE user_id = ? AND mastered = 0
      AND (
        last_review_at IS NULL OR
        julianday('now') - julianday(last_review_at) >=
        CASE
          WHEN wrong_count = 1 THEN 1
          WHEN wrong_count = 2 THEN 3
          WHEN wrong_count = 3 THEN 7
          ELSE 15
        END
      )
      ORDER BY wrong_count DESC, created_at ASC
      LIMIT ?
    `).all(req.userId, parseInt(limit));

    const reviewQuestions = questions.map(q => ({
      ...q,
      question_data: JSON.parse(q.question_data),
      review_reason: getReviewReason(q.wrong_count, q.last_review_at)
    }));

    res.json({
      questions: reviewQuestions,
      total: reviewQuestions.length,
      message: reviewQuestions.length > 0
        ? '今日需要复习的错题'
        : '今日无需复习，继续保持！'
    });
  } catch (error) {
    console.error('获取复习错题错误:', error);
    res.status(500).json({ error: '获取复习错题失败' });
  }
});

/**
 * 获取错题详情
 * GET /api/v1/wrong-questions/:id
 */
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();
    const question = db.prepare(
      'SELECT * FROM wrong_questions WHERE id = ? AND user_id = ?'
    ).get(req.params.id, req.userId);

    if (!question) {
      return res.status(404).json({ error: '错题不存在' });
    }

    res.json({
      ...question,
      question_data: JSON.parse(question.question_data),
      mastered: Boolean(question.mastered)
    });
  } catch (error) {
    console.error('获取错题详情错误:', error);
    res.status(500).json({ error: '获取错题详情失败' });
  }
});

/**
 * 添加错题
 * POST /api/v1/wrong-questions
 */
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      subject,
      question_type,
      question_id,
      question_data,
      user_answer,
      correct_answer
    } = req.body;

    // 验证必填字段
    if (!subject || !question_type || !question_data || !user_answer || !correct_answer) {
      return res.status(400).json({ error: '缺少必填字段' });
    }

    const db = await getDatabase();

    // 检查是否已存在相同的错题
    const existing = db.prepare(`
      SELECT * FROM wrong_questions
      WHERE user_id = ? AND subject = ? AND question_type = ?
      AND (question_id = ? OR question_data = ?)
      AND mastered = 0
    `).get(
      req.userId,
      subject,
      question_type,
      question_id || null,
      JSON.stringify(question_data)
    );

    if (existing) {
      // 更新错误次数
      db.prepare(`
        UPDATE wrong_questions
        SET wrong_count = wrong_count + 1,
            updated_at = CURRENT_TIMESTAMP,
            user_answer = ?
        WHERE id = ?
      `).run(user_answer, existing.id);

      return res.json({
        message: '错题已存在，已更新错误次数',
        question_id: existing.id,
        wrong_count: existing.wrong_count + 1
      });
    }

    // 插入新错题
    const result = db.prepare(`
      INSERT INTO wrong_questions
      (user_id, subject, question_type, question_id, question_data, user_answer, correct_answer)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.userId,
      subject,
      question_type,
      question_id || null,
      JSON.stringify(question_data),
      user_answer,
      correct_answer
    );

    res.status(201).json({
      message: '错题添加成功',
      question_id: result.lastInsertRowid
    });
  } catch (error) {
    console.error('添加错题错误:', error);
    res.status(500).json({ error: '添加错题失败' });
  }
});

/**
 * 更新错题（重做）
 * PUT /api/v1/wrong-questions/:id
 */
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { is_correct, user_answer } = req.body;

    const db = await getDatabase();
    const question = db.prepare(
      'SELECT * FROM wrong_questions WHERE id = ? AND user_id = ?'
    ).get(req.params.id, req.userId);

    if (!question) {
      return res.status(404).json({ error: '错题不存在' });
    }

    if (is_correct) {
      // 答对了，标记为已掌握
      db.prepare(`
        UPDATE wrong_questions
        SET mastered = 1,
            updated_at = CURRENT_TIMESTAMP,
            last_review_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(req.params.id);

      return res.json({
        message: '恭喜！错题已掌握',
        mastered: true
      });
    } else {
      // 答错了，增加错误次数
      db.prepare(`
        UPDATE wrong_questions
        SET wrong_count = wrong_count + 1,
            updated_at = CURRENT_TIMESTAMP,
            last_review_at = CURRENT_TIMESTAMP,
            user_answer = ?
        WHERE id = ?
      `).run(user_answer, req.params.id);

      return res.json({
        message: '继续加油，还需要再练习',
        mastered: false,
        wrong_count: question.wrong_count + 1
      });
    }
  } catch (error) {
    console.error('更新错题错误:', error);
    res.status(500).json({ error: '更新错题失败' });
  }
});

/**
 * 删除错题（掌握后手动删除）
 * DELETE /api/v1/wrong-questions/:id
 */
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();
    const result = db.prepare(
      'DELETE FROM wrong_questions WHERE id = ? AND user_id = ?'
    ).run(req.params.id, req.userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: '错题不存在' });
    }

    res.json({ message: '错题已删除' });
  } catch (error) {
    console.error('删除错题错误:', error);
    res.status(500).json({ error: '删除错题失败' });
  }
});

/**
 * 获取复习原因文本
 */
function getReviewReason(wrongCount, lastReviewAt) {
  if (!lastReviewAt) {
    return '首次复习';
  }

  const intervals = {
    1: '1天后',
    2: '3天后',
    3: '7天后',
    4: '15天后'
  };

  const interval = intervals[Math.min(wrongCount, 4)] || '15天后';
  return `上次错误${wrongCount}次，建议${interval}复习`;
}

export default router;
