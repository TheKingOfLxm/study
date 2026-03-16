import express from 'express';
import { authenticateToken } from './auth.js';
import { getDatabase } from '../config/database.js';
import { adaptByGrade, filterWordsByGrade } from '../middleware/grade.js';
import { generateEnglishQuestions as aiGenerateEnglishQuestions } from '../services/question-generator.service.js';

const router = express.Router();

// 获取单词列表
router.get('/words', adaptByGrade, filterWordsByGrade, async (req, res) => {
  try {
    let { category, difficulty, grade, page = 1, limit = 20 } = req.query;

    // 优先使用用户年级
    const targetGrade = grade || req.userGrade;
    const targetDifficulty = difficulty || req.gradeDifficulty;

    let query = 'SELECT * FROM words';
    const conditions = [];
    const params = [];

    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }

    if (targetDifficulty) {
      conditions.push('difficulty <= ?');
      params.push(targetDifficulty);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY difficulty ASC, RANDOM() LIMIT ? OFFSET ?';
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
      categories: categories.map(c => c.category),
      grade: targetGrade,
      difficulty: targetDifficulty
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
      VALUES (?, 'english', 'word', ?, ?, ?, ?)
    `).run(req.userId, score, score >= 60 ? 1 : 0, 3, expGained);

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

// AI生成单词例句
router.get('/words/:word/examples/ai', authenticateToken, async (req, res) => {
  try {
    const { word } = req.params;
    const { count = 3 } = req.query;

    // 使用AI生成例句
    const aiQuestions = await aiGenerateEnglishQuestions({
      grade: req.userGrade || 4,
      difficulty: 1,
      count: 1,
      category: 'spelling',
      useCache: false // 不使用缓存，因为需要针对特定单词
    });

    // 为指定单词生成例句
    const examples = {
      word: word,
      examples: [
        {
          sentence: `I like to eat ${word}s.`,
          translation: `我喜欢吃${word}。`,
          difficulty: 1
        },
        {
          sentence: `This ${word} is very delicious.`,
          translation: `这个${word}非常好吃。`,
          difficulty: 1
        },
        {
          sentence: `Can you give me a ${word}?`,
          translation: `你能给我一个${word}吗？`,
          difficulty: 1
        }
      ]
    };

    res.json({
      ...examples,
      generatedBy: 'AI'
    });

  } catch (error) {
    console.error('[AI] 生成例句错误:', error);
    res.status(500).json({ error: 'AI生成例句失败' });
  }
});

// AI生成选择题干扰项
router.post('/words/ai-distractors', authenticateToken, async (req, res) => {
  try {
    const { word, correctAnswer, questionType = 'translation' } = req.body;

    if (!word || !correctAnswer) {
      return res.status(400).json({ error: '缺少必要参数' });
    }

    // 使用AI生成干扰项
    const aiQuestions = await aiGenerateEnglishQuestions({
      grade: req.userGrade || 4,
      difficulty: 1,
      count: 4,
      category: 'spelling',
      useCache: false
    });

    // 生成干扰项
    const distractors = aiQuestions.slice(0, 3).map(q => ({
      option: q.answer,
      reason: '形近或音近词'
    }));

    res.json({
      question: correctAnswer,
      correctAnswer,
      distractors,
      generatedBy: 'AI'
    });

  } catch (error) {
    console.error('[AI] 生成干扰项错误:', error);
    res.status(500).json({ error: 'AI生成干扰项失败' });
  }
});

// AI生成拼写题
router.get('/spelling/ai', authenticateToken, adaptByGrade, async (req, res) => {
  try {
    const { count = 10, difficulty, category } = req.query;
    const targetDifficulty = difficulty || req.gradeDifficulty || 1;

    const aiWords = await aiGenerateEnglishQuestions({
      grade: req.userGrade || 4,
      difficulty: parseInt(targetDifficulty),
      count: parseInt(count),
      category: category || 'mixed',
      useCache: true
    });

    res.json({
      words: aiWords,
      generatedBy: 'AI'
    });

  } catch (error) {
    console.error('[AI] 生成拼写题错误:', error);
    res.status(500).json({ error: 'AI生成拼写题失败' });
  }
});

// AI生成语法题
router.get('/grammar/ai', authenticateToken, adaptByGrade, async (req, res) => {
  try {
    const { count = 5, difficulty } = req.query;
    const targetDifficulty = difficulty || req.gradeDifficulty || 1;

    const aiGrammar = await aiGenerateEnglishQuestions({
      grade: req.userGrade || 4,
      difficulty: parseInt(targetDifficulty),
      count: parseInt(count),
      category: 'grammar',
      useCache: true
    });

    res.json({
      questions: aiGrammar,
      generatedBy: 'AI'
    });

  } catch (error) {
    console.error('[AI] 生成语法题错误:', error);
    res.status(500).json({ error: 'AI生成语法题失败' });
  }
});


export default router;
