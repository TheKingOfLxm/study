import express from 'express';
import { authenticateToken } from './auth.js';
import { getDatabase } from '../config/database.js';

const router = express.Router();

// 获取古诗列表
router.get('/poems', async (req, res) => {
  try {
    const { difficulty, page = 1, limit = 20 } = req.query;

    let sql = 'SELECT * FROM poems';
    const params = [];

    if (difficulty) {
      sql += ' WHERE difficulty = ?';
      params.push(difficulty);
    }

    sql += ' ORDER BY difficulty ASC, id ASC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const db = await getDatabase();
    const poems = db.prepare(sql).all(...params);

    // 获取总数
    let countSql = 'SELECT COUNT(*) as count FROM poems';
    if (difficulty) {
      countSql += ' WHERE difficulty = ?';
    }
    const { count } = db.prepare(countSql).get(...(difficulty ? [difficulty] : []));

    res.json({
      poems: poems.map(p => ({
        ...p,
        // 隐藏内容用于测试模式
        contentForQuiz: p.content.replace(/\n/g, ' ').replace(/[，。]/g, ' ')
      })),
      total: count,
      page: parseInt(page),
      pageSize: parseInt(limit)
    });
  } catch (error) {
    console.error('获取古诗列表错误:', error);
    res.status(500).json({ error: '获取古诗列表失败' });
  }
});

// 获取古诗详情
router.get('/poems/:id', async (req, res) => {
  try {
    const db = await getDatabase();
    const poem = db.prepare('SELECT * FROM poems WHERE id = ?').get(req.params.id);

    if (!poem) {
      return res.status(404).json({ error: '古诗不存在' });
    }

    res.json({ poem, learned: false });
  } catch (error) {
    console.error('获取古诗详情错误:', error);
    res.status(500).json({ error: '获取古诗详情失败' });
  }
});

// 提交古诗测试
router.post('/poems/:id/quiz', authenticateToken, async (req, res) => {
  try {
    const { answers } = req.body;
    const poemId = req.params.id;

    const db = await getDatabase();
    const poem = db.prepare('SELECT * FROM poems WHERE id = ?').get(poemId);

    if (!poem) {
      return res.status(404).json({ error: '古诗不存在' });
    }

    // 简单评分逻辑
    let correct = 0;
    let total = 0;

    if (answers?.title === poem.title) correct++;
    total++;

    if (answers?.author === poem.author) correct++;
    total++;

    if (answers?.content) {
      const userContent = answers.content.replace(/\s/g, '');
      const originalContent = poem.content.replace(/\s/g, '');
      if (userContent === originalContent) {
        correct += 3;
      } else if (userContent.includes(originalContent.substring(0, 10))) {
        correct += 1;
      }
      total += 3;
    }

    const score = Math.round((correct / total) * 100);

    // 记录学习
    const isPerfect = score === 100;
    db.prepare(`
      INSERT INTO study_records (user_id, subject, type, content_id, score, correct, time_spent, exp_gained)
      VALUES (?, 'chinese', 'poem', ?, ?, ?, ?, ?)
    `).run(req.userId, poemId, score, isPerfect ? 1 : 0, 5, score >= 60 ? 10 : 5);

    const treasureDrop = Math.random() < 0.3;

    res.json({
      score,
      correct,
      total,
      isPerfect,
      expGained: score >= 60 ? 10 : 5,
      treasureDrop,
      poem
    });
  } catch (error) {
    console.error('提交古诗测试错误:', error);
    res.status(500).json({ error: '提交古诗测试失败' });
  }
});

// 获取成语列表
router.get('/idioms', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const db = await getDatabase();
    const idioms = db.prepare(`
      SELECT * FROM idioms
      ORDER BY RANDOM()
      LIMIT ? OFFSET ?
    `).all(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const { count } = db.prepare('SELECT COUNT(*) as count FROM idioms').get();

    res.json({
      idioms,
      total: count,
      page: parseInt(page),
      pageSize: parseInt(limit)
    });
  } catch (error) {
    console.error('获取成语列表错误:', error);
    res.status(500).json({ error: '获取成语列表失败' });
  }
});

// 提交成语测试
router.post('/idioms/quiz', authenticateToken, async (req, res) => {
  try {
    const { answers } = req.body;

    let correct = 0;
    let total = 0;
    const results = [];

    const db = await getDatabase();

    for (const answer of answers) {
      const idiom = db.prepare('SELECT * FROM idioms WHERE id = ?').get(answer.id);

      if (!idiom) continue;

      let isCorrect = false;

      if (answer.type === 'fillBlank') {
        isCorrect = idiom.text.includes(answer.fill);
      } else if (answer.type === 'selectExplanation') {
        isCorrect = answer.selected === idiom.explanation;
      }

      if (isCorrect) correct++;
      total++;

      results.push({
        id: idiom.id,
        text: idiom.text,
        isCorrect
      });
    }

    const score = Math.round((correct / total) * 100);

    db.prepare(`
      INSERT INTO study_records (user_id, subject, type, score, correct, time_spent, exp_gained)
      VALUES (?, 'chinese', 'idiom', ?, ?, ?, ?, ?)
    `).run(req.userId, score, score >= 60 ? 1 : 0, 3, Math.round(correct * 2));

    res.json({
      score,
      correct,
      total,
      results,
      expGained: Math.round(correct * 2)
    });
  } catch (error) {
    console.error('提交成语测试错误:', error);
    res.status(500).json({ error: '提交成语测试失败' });
  }
});

export default router;
