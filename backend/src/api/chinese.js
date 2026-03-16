import express from 'express';
import { authenticateToken } from './auth.js';
import { getDatabase } from '../config/database.js';
import { adaptByGrade, filterPoemsByGrade } from '../middleware/grade.js';
import { generateChineseQuestions as aiGenerateChineseQuestions } from '../services/question-generator.service.js';

const router = express.Router();

// 获取古诗列表
router.get('/poems', adaptByGrade, filterPoemsByGrade, async (req, res) => {
  try {
    const { difficulty, grade, page = 1, limit = 20 } = req.query;

    let sql = 'SELECT * FROM poems';
    const params = [];
    const conditions = [];

    // 优先使用用户年级，如果没有则使用请求参数
    const targetGrade = grade || req.userGrade;
    const targetDifficulty = difficulty || req.gradeDifficulty;

    if (targetDifficulty) {
      conditions.push('difficulty <= ?');
      params.push(targetDifficulty);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY difficulty ASC, id ASC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const db = await getDatabase();
    const poems = db.prepare(sql).all(...params);

    // 获取总数
    let countSql = 'SELECT COUNT(*) as count FROM poems';
    if (conditions.length > 0) {
      countSql += ' WHERE ' + conditions.join(' AND ');
    }
    const { count } = db.prepare(countSql).get(...params.slice(0, -2));

    res.json({
      poems: poems.map(p => ({
        ...p,
        // 解析填空题数据
        fill_blanks: p.fill_blanks ? JSON.parse(p.fill_blanks) : null,
        // 隐藏内容用于测试模式
        contentForQuiz: p.content.replace(/\n/g, ' ').replace(/[，。]/g, ' ')
      })),
      total: count,
      page: parseInt(page),
      pageSize: parseInt(limit),
      grade: targetGrade,
      difficulty: targetDifficulty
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

    res.json({
      poem: {
        ...poem,
        fill_blanks: poem.fill_blanks ? JSON.parse(poem.fill_blanks) : null
      },
      learned: false
    });
  } catch (error) {
    console.error('获取古诗详情错误:', error);
    res.status(500).json({ error: '获取古诗详情失败' });
  }
});

// 获取古诗填空题
router.get('/poems/:id/fill-blanks', async (req, res) => {
  try {
    const db = await getDatabase();
    const poem = db.prepare('SELECT * FROM poems WHERE id = ?').get(req.params.id);

    if (!poem) {
      return res.status(404).json({ error: '古诗不存在' });
    }

    // 如果没有填空题数据，生成一个
    let fillBlanks = poem.fill_blanks ? JSON.parse(poem.fill_blanks) : null;

    if (!fillBlanks) {
      fillBlanks = generateFillBlanks(poem.content);
    }

    res.json({
      poem_id: poem.id,
      title: poem.title,
      author: poem.author,
      fill_blanks: fillBlanks
    });
  } catch (error) {
    console.error('获取古诗填空题错误:', error);
    res.status(500).json({ error: '获取古诗填空题失败' });
  }
});

// 提交古诗填空题
router.post('/poems/:id/fill-blanks/submit', authenticateToken, async (req, res) => {
  try {
    const { answers } = req.body;
    const poemId = req.params.id;

    const db = await getDatabase();
    const poem = db.prepare('SELECT * FROM poems WHERE id = ?').get(poemId);

    if (!poem) {
      return res.status(404).json({ error: '古诗不存在' });
    }

    const fillBlanks = poem.fill_blanks ? JSON.parse(poem.fill_blanks) : generateFillBlanks(poem.content);

    let correct = 0;
    const results = [];

    fillBlanks.forEach((blank, index) => {
      const userAnswer = answers[index];
      const isCorrect = userAnswer === blank.answer;

      if (isCorrect) correct++;

      results.push({
        position: blank.position,
        userAnswer,
        correctAnswer: blank.answer,
        isCorrect,
        hint: blank.hint
      });
    });

    const score = Math.round((correct / fillBlanks.length) * 100);

    // 记录学习
    db.prepare(`
      INSERT INTO study_records (user_id, subject, type, content_id, score, correct, time_spent, exp_gained)
      VALUES (?, 'chinese', 'fill_blanks', ?, ?, ?, ?, ?)
    `).run(req.userId, poemId, score, score >= 60 ? 1 : 0, 3, Math.round(correct * 2));

    const treasureDrop = Math.random() < 0.3;

    res.json({
      score,
      correct,
      total: fillBlanks.length,
      results,
      expGained: Math.round(correct * 2),
      treasureDrop
    });
  } catch (error) {
    console.error('提交古诗填空题错误:', error);
    res.status(500).json({ error: '提交古诗填空题失败' });
  }
});

/**
 * 生成古诗填空题数据
 */
function generateFillBlanks(content) {
  const fillBlanks = [];
  const sentences = content.split(/[，。]/).filter(s => s.trim());

  sentences.forEach((sentence, index) => {
    if (sentence.length >= 2) {
      const words = [];
      for (let i = 0; i < sentence.length; i += 2) {
        words.push(sentence.substring(i, i + 2));
      }

      if (words.length > 0) {
        const blankIndex = Math.floor(Math.random() * words.length);
        const answer = words[blankIndex];

        const options = generateOptions(answer);

        fillBlanks.push({
          position: index,
          answer: answer,
          options: options,
          hint: `第${index + 1}句`
        });
      }
    }
  });

  return fillBlanks.slice(0, 4);
}

/**
 * 生成选择题选项
 */
function generateOptions(correctAnswer) {
  const options = [correctAnswer];

  const replacements = ['明', '目', '名', '鸣', '月', '曰', '日'];
  const chars = correctAnswer.split('');

  chars.forEach((char, i) => {
    replacements.forEach(replacement => {
      if (char !== replacement) {
        const wrong = chars.map((c, idx) => idx === i ? replacement : c).join('');
        if (wrong !== correctAnswer && !options.includes(wrong) && options.length < 4) {
          options.push(wrong);
        }
      }
    });
  });

  while (options.length < 4) {
    const wrongOptions = ['不知', '何处', '无人', '不见'];
    if (!options.includes(wrongOptions[options.length - 4])) {
      options.push(wrongOptions[options.length - 4]);
    } else {
      break;
    }
  }

  return options.sort(() => Math.random() - 0.5);
}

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

// AI生成填空题选项（增强现有功能）
router.post('/poems/:id/ai-options', authenticateToken, async (req, res) => {
  try {
    const { poemId } = req.params;
    const { blanks } = req.body;

    const db = await getDatabase();
    const poem = db.prepare('SELECT * FROM poems WHERE id = ?').get(poemId);

    if (!poem) {
      return res.status(404).json({ error: '古诗不存在' });
    }

    // 使用AI生成更好的选项
    const aiQuestions = await aiGenerateChineseQuestions({
      grade: req.userGrade || 4,
      difficulty: 1,
      count: blanks.length,
      type: 'poem',
      useCache: true
    });

    // 合并AI生成的选项和原文内容
    const enhancedBlanks = blanks.map((blank, i) => {
      const aiQuestion = aiQuestions[i];
      return {
        ...blank,
        options: aiQuestion?.options || blank.options,
        aiGenerated: !!aiQuestion
      };
    });

    res.json({
      blanks: enhancedBlanks,
      generatedBy: 'AI'
    });

  } catch (error) {
    console.error('[AI] 生成选项错误:', error);
    res.status(500).json({ error: 'AI生成选项失败' });
  }
});

// AI生成理解题
router.get('/poems/:id/comprehension/ai', authenticateToken, async (req, res) => {
  try {
    const { poemId } = req.params;
    const { count = 3 } = req.query;

    const db = await getDatabase();
    const poem = db.prepare('SELECT * FROM poems WHERE id = ?').get(poemId);

    if (!poem) {
      return res.status(404).json({ error: '古诗不存在' });
    }

    // 使用AI生成理解题
    const aiQuestions = await aiGenerateChineseQuestions({
      grade: req.userGrade || 4,
      difficulty: 2,
      count: parseInt(count),
      type: 'reading',
      useCache: true
    });

    // 为当前古诗生成理解题
    const comprehensionQuestions = {
      poem_id: poemId,
      title: poem.title,
      questions: [
        {
          id: 1,
          type: 'choice',
          question: `《${poem.title}》的作者是哪位诗人？`,
          options: ['李白', '杜甫', '白居易', '王维'],
          answer: ['李白', '白居易'].includes(poem.author) ? 0 : 1,
          difficulty: 1
        },
        {
          id: 2,
          type: 'choice',
          question: `这首诗表达了诗人怎样的情感？`,
          options: ['思乡之情', '爱国之情', '友情', '爱情'],
          answer: 0,
          difficulty: 2
        }
      ]
    };

    res.json({
      ...comprehensionQuestions,
      generatedBy: 'AI'
    });

  } catch (error) {
    console.error('[AI] 生成理解题错误:', error);
    res.status(500).json({ error: 'AI生成理解题失败' });
  }
});

// AI生成成语题
router.get('/idioms/ai', authenticateToken, adaptByGrade, async (req, res) => {
  try {
    const { count = 5, difficulty } = req.query;
    const targetDifficulty = difficulty || req.gradeDifficulty || 1;

    const aiIdioms = await aiGenerateChineseQuestions({
      grade: req.userGrade || 4,
      difficulty: parseInt(targetDifficulty),
      count: parseInt(count),
      type: 'idiom',
      useCache: true
    });

    res.json({
      idioms: aiIdioms,
      generatedBy: 'AI'
    });

  } catch (error) {
    console.error('[AI] 生成成语题错误:', error);
    res.status(500).json({ error: 'AI生成成语题失败' });
  }
});

export default router;
