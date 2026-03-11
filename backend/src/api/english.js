import express from 'express';
import { authenticateToken } from './auth.js';
import { getDatabase } from '../config/database.js';

const router = express.Router();

// 获取单词列表
router.get('/words', async (req, res) => {
  try {
    const { category, difficulty, page = 1, limit = 20 } = req.query;

    let query = 'SELECT * FROM words';
    const conditions = [];
    const params = [];

    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }

    if (difficulty) {
      conditions.push('difficulty = ?');
      params.push(difficulty);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY RANDOM() LIMIT ? OFFSET ?';
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const db = await getDatabase();
    const words = db.prepare(query).all(...params);

    // 获取总数
    let countQuery = 'SELECT COUNT(*) as count FROM words';
    if (conditions.length > 0) {
      countQuery += ' WHERE ' + conditions.join(' AND ');
    }
    const { count } = db.prepare(countQuery).get(...params.slice(0, -2));

    // 获取所有分类
    const categories = db.prepare(`
      SELECT DISTINCT category FROM words WHERE category IS NOT NULL ORDER BY category
    `).all();

    res.json({
      words,
      total: count,
      page: parseInt(page),
      pageSize: parseInt(limit),
      categories: categories.map(c => c.category)
    });
  } catch (error) {
    console.error('获取单词列表错误:', error);
    res.status(500).json({ error: '获取单词列表失败' });
  }
});

// 获取单词详情
router.get('/words/:id', async (req, res) => {
  try {
    const db = await getDatabase();
    const word = db.prepare('SELECT * FROM words WHERE id = ?').get(req.params.id);

    if (!word) {
      return res.status(404).json({ error: '单词不存在' });
    }

    res.json({ word });
  } catch (error) {
    console.error('获取单词详情错误:', error);
    res.status(500).json({ error: '获取单词详情失败' });
  }
});

// 提交单词测试
router.post('/quiz', authenticateToken, async (req, res) => {
  try {
    const { answers } = req.body;

    let correct = 0;
    let total = answers.length;
    const results = [];

    const db = await getDatabase();

    for (const answer of answers) {
      const word = db.prepare('SELECT * FROM words WHERE id = ?').get(answer.id);

      if (!word) continue;

      let isCorrect = false;

      if (answer.type === 'translation') {
        isCorrect = answer.userAnswer.toLowerCase() === word.translation.toLowerCase();
      } else if (answer.type === 'spelling') {
        isCorrect = answer.userAnswer.toLowerCase() === word.word.toLowerCase();
      } else if (answer.type === 'select') {
        isCorrect = answer.selected === word.translation;
      }

      if (isCorrect) correct++;

      results.push({
        id: word.id,
        word: word.word,
        translation: word.translation,
        isCorrect
      });
    }

    const score = Math.round((correct / total) * 100);
    const expGained = correct * 3;

    // 记录学习
    db.prepare(`
      INSERT INTO study_records (user_id, subject, type, score, correct, time_spent, exp_gained)
      VALUES (?, 'english', 'word', ?, ?, ?, ?, ?)
    `).run(req.userId, score, score >= 60, 3, expGained);

    // 计算宝箱掉落
    const treasureDrop = Math.random() < 0.3;

    res.json({
      score,
      correct,
      total,
      results,
      expGained,
      treasureDrop
    });
  } catch (error) {
    console.error('提交单词测试错误:', error);
    res.status(500).json({ error: '提交单词测试失败' });
  }
});

// 获取单词发音（返回URL供前端使用）
router.get('/audio/:word', (req, res) => {
  try {
    const word = req.params.word;

    // 使用有道免费TTS API
    const audioUrl = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(word)}&type=1`;

    res.json({ audioUrl, word });
  } catch (error) {
    console.error('获取单词发音错误:', error);
    res.status(500).json({ error: '获取单词发音失败' });
  }
});

// 获取每日单词
router.get('/daily', async (req, res) => {
  try {
    const db = await getDatabase();
    // 随机选择5个单词作为每日单词
    const words = db.prepare(`
      SELECT * FROM words
      ORDER BY RANDOM()
      LIMIT 5
    `).all();

    res.json({ words, date: new Date().toISOString().split('T')[0] });
  } catch (error) {
    console.error('获取每日单词错误:', error);
    res.status(500).json({ error: '获取每日单词失败' });
  }
});

export default router;
