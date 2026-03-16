import express from 'express';
import { authenticateToken } from './auth.js';
import { getDatabase } from '../config/database.js';
import { adaptByGrade, generateMathByGrade } from '../middleware/grade.js';
import { generateMathQuestions as aiGenerateMathQuestions } from '../services/question-generator.service.js';

const router = express.Router();

// 生成口算题
router.get('/calculation', authenticateToken, adaptByGrade, async (req, res) => {
  try {
    // 优先使用用户年级对应的难度
    let { count = 10, difficulty, grade, useAI = 'false' } = req.query;
    difficulty = difficulty || req.gradeDifficulty || 1;
    const userGrade = req.userGrade || parseInt(grade) || 1;

    // 如果启用AI且难度足够高，尝试使用AI生成
    if (useAI === 'true' && difficulty >= 2) {
      try {
        const aiProblems = await aiGenerateMathQuestions({
          grade: userGrade,
          difficulty,
          count: parseInt(count),
          questionType: 'calculation',
          useCache: true,
          userData: {}
        });

        // 添加竖式格式数据
        const problemsWithVertical = aiProblems.map((p, i) => ({
          ...p,
          id: i + 1,
          vertical: generateVerticalFormat(p.num1, p.num2, p.operation)
        }));

        return res.json({
          problems: problemsWithVertical,
          grade: userGrade,
          difficulty,
          generatedBy: 'AI'
        });
      } catch (aiError) {
        console.warn('AI生成失败，使用传统方式:', aiError.message);
        // 降级到传统生成方式
      }
    }

    // 传统生成方式（保留原逻辑作为降级方案）
    const problems = [];
    const operations = ['+', '-'];

    // 根据难度和年级确定运算类型
    if (difficulty >= 2) operations.push('*');
    if (difficulty >= 4) operations.push('/');

    // 根据年级调整数字范围
    const numRange = getNumberRangeByGrade(userGrade);

    for (let i = 0; i < parseInt(count); i++) {
      const op = operations[Math.floor(Math.random() * operations.length)];
      let num1, num2, answer;

      switch (op) {
        case '+':
          num1 = Math.floor(Math.random() * numRange.max) + numRange.min;
          num2 = Math.floor(Math.random() * numRange.max) + numRange.min;
          answer = num1 + num2;
          break;
        case '-':
          num1 = Math.floor(Math.random() * numRange.max) + numRange.min + 5;
          num2 = Math.floor(Math.random() * Math.min(num1, numRange.max));
          answer = num1 - num2;
          break;
        case '*':
          num1 = Math.floor(Math.random() * numRange.multiplyMax) + 1;
          num2 = Math.floor(Math.random() * 9) + 1;
          answer = num1 * num2;
          break;
        case '/':
          num2 = Math.floor(Math.random() * 9) + 1;
          answer = Math.floor(Math.random() * numRange.multiplyMax) + 1;
          num1 = num2 * answer;
          break;
      }

      problems.push({
        id: i + 1,
        num1,
        num2,
        operation: op,
        answer,
        // 竖式格式数据
        vertical: generateVerticalFormat(num1, num2, op)
      });
    }

    res.json({
      problems,
      grade: userGrade,
      difficulty,
      generatedBy: 'Traditional'
    });
  } catch (error) {
    console.error('生成口算题错误:', error);
    res.status(500).json({ error: '生成口算题失败' });
  }
});

// AI生成口算题（新接口）
router.get('/calculation/ai', authenticateToken, adaptByGrade, async (req, res) => {
  try {
    let { count = 10, difficulty, grade } = req.query;
    difficulty = difficulty || req.gradeDifficulty || 1;
    const userGrade = req.userGrade || parseInt(grade) || 1;

    // 获取用户历史数据（用于个性化）
    const db = await getDatabase();
    const userStats = db.prepare(`
      SELECT
        COUNT(*) as total_attempts,
        SUM(CASE WHEN score >= 80 THEN 1 ELSE 0 END) as good_attempts
      FROM study_records
      WHERE user_id = ? AND subject = 'math' AND type = 'calculation'
    `).get(req.userId);

    const accuracyRate = userStats?.total_attempts > 0
      ? userStats.good_attempts / userStats.total_attempts
      : 0.5;

    // 获取薄弱知识点
    const weakPoints = [];
    if (accuracyRate < 0.6) {
      weakPoints.push('基础计算');
    }

    const aiProblems = await aiGenerateMathQuestions({
      grade: userGrade,
      difficulty,
      count: parseInt(count),
      questionType: 'calculation',
      weakPoints,
      useCache: true,
      userData: { accuracyRate }
    });

    // 添加竖式格式数据
    const problemsWithVertical = aiProblems.map((p, i) => ({
      ...p,
      id: i + 1,
      vertical: generateVerticalFormat(p.num1, p.num2, p.operation)
    }));

    res.json({
      problems: problemsWithVertical,
      grade: userGrade,
      difficulty,
      generatedBy: 'AI',
      personalized: {
        accuracyRate: Math.round(accuracyRate * 100) + '%',
        adjusted: weakPoints.length > 0
      }
    });

  } catch (error) {
    console.error('[AI] 生成口算题错误:', error);
    res.status(500).json({ error: 'AI生成口算题失败' });
  }
});

/**
 * 根据年级获取数字范围
 */
function getNumberRangeByGrade(grade) {
  const ranges = {
    1: { min: 1, max: 20, multiplyMax: 5 },
    2: { min: 1, max: 20, multiplyMax: 9 },
    3: { min: 1, max: 100, multiplyMax: 9 },
    4: { min: 1, max: 100, multiplyMax: 12 },
    5: { min: 1, max: 100, multiplyMax: 20 },
    6: { min: 1, max: 100, multiplyMax: 20 }
  };
  return ranges[grade] || ranges[1];
}

/**
 * 生成竖式格式数据
 */
function generateVerticalFormat(num1, num2, operation) {
  const format = {
    num1: num1.toString(),
    num2: num2.toString(),
    operation: operation,
    // 计算进位标记
    carries: [],
    // 计算借位标记
    borrows: []
  };

  // 加法进位计算
  if (operation === '+') {
    let sum = num1 + num2;
    let carry = 0;
    let str1 = num1.toString();
    let str2 = num2.toString();

    for (let i = 0; i < Math.max(str1.length, str2.length); i++) {
      const digit1 = parseInt(str1[str1.length - 1 - i]) || 0;
      const digit2 = parseInt(str2[str2.length - 1 - i]) || 0;
      const digitSum = digit1 + digit2 + carry;

      if (digitSum >= 10) {
        format.carries.push({
          position: i,
          value: 1
        });
        carry = 1;
      } else {
        carry = 0;
      }
    }
  }

  // 减法借位计算
  if (operation === '-') {
    let str1 = num1.toString();
    let str2 = num2.toString();

    for (let i = 0; i < str2.length; i++) {
      const digit1 = parseInt(str1[str1.length - 1 - i]) || 0;
      const digit2 = parseInt(str2[str2.length - 1 - i]) || 0;

      if (digit1 < digit2) {
        format.borrows.push({
          position: i,
          value: 10
        });
      }
    }
  }

  return format;
}

// 提交口算答案
router.post('/calculation/submit', authenticateToken, async (req, res) => {
  try {
    const { answers } = req.body;

    let correct = 0;
    let total = answers.length;
    const results = [];

    for (const answer of answers) {
      const isCorrect = parseInt(answer.userAnswer) === answer.correctAnswer;
      if (isCorrect) correct++;

      results.push({
        id: answer.id,
        num1: answer.num1,
        num2: answer.num2,
        operation: answer.operation,
        userAnswer: answer.userAnswer,
        correctAnswer: answer.correctAnswer,
        isCorrect
      });
    }

    const score = Math.round((correct / total) * 100);
    const isPerfect = score === 100;
    const expGained = correct * 2;

    const db = await getDatabase();
    db.prepare(`
      INSERT INTO study_records (user_id, subject, type, score, correct, time_spent, exp_gained)
      VALUES (?, 'math', 'calculation', ?, ?, ?, ?)
    `).run(req.userId, score, isPerfect ? 1 : 0, Math.round(total * 0.5), expGained);

    const treasureDrop = Math.random() < 0.3;

    res.json({
      score,
      correct,
      total,
      isPerfect,
      expGained,
      treasureDrop,
      results
    });
  } catch (error) {
    console.error('提交口算答案错误:', error);
    res.status(500).json({ error: '提交口算答案失败' });
  }
});

// 获取应用题
router.get('/word-problems', (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const problems = [
      {
        id: 1,
        question: '小明有25个苹果，吃了8个，又买了12个，现在有多少个苹果？',
        answer: '29',
        explanation: '25 - 8 + 12 = 29',
        difficulty: 1
      },
      {
        id: 2,
        question: '一本书有120页，小红第一天看了30页，第二天看了25页，还剩多少页没看？',
        answer: '65',
        explanation: '120 - 30 - 25 = 65',
        difficulty: 1
      },
      {
        id: 3,
        question: '一个长方形的长是15厘米，宽是8厘米，求它的周长和面积？',
        answer: '周长46厘米，面积120平方厘米',
        explanation: '周长：(15+8)×2=46厘米，面积：15×8=120平方厘米',
        difficulty: 2
      },
      {
        id: 4,
        question: '买3支钢笔要24元，买5支同样的钢笔要多少钱？',
        answer: '40',
        explanation: '24÷3×5 = 40元',
        difficulty: 2
      },
      {
        id: 5,
        question: '停车场有汽车45辆，开走了18辆，又开来了23辆，现在有多少辆？',
        answer: '50',
        explanation: '45 - 18 + 23 = 50辆',
        difficulty: 1
      }
    ];

    const start = (parseInt(page) - 1) * parseInt(limit);
    const paginated = problems.slice(start, start + parseInt(limit));

    res.json({
      problems: paginated,
      total: problems.length,
      page: parseInt(page),
      pageSize: parseInt(limit)
    });
  } catch (error) {
    console.error('获取应用题错误:', error);
    res.status(500).json({ error: '获取应用题失败' });
  }
});

// 提交应用题答案
router.post('/word-problems/:id/submit', authenticateToken, async (req, res) => {
  try {
    const { answer } = req.body;
    const problemId = req.params.id;

    const isCorrect = answer === req.body.correctAnswer;
    const score = isCorrect ? 100 : 0;

    const db = await getDatabase();
    db.prepare(`
      INSERT INTO study_records (user_id, subject, type, content_id, score, correct, time_spent, exp_gained)
      VALUES (?, 'math', 'word_problem', ?, ?, ?, ?, ?)
    `).run(req.userId, problemId, score, isCorrect ? 1 : 0, 2, isCorrect ? 15 : 3);

    const treasureDrop = isCorrect && Math.random() < 0.3;

    res.json({
      score,
      isCorrect,
      expGained: isCorrect ? 15 : 3,
      treasureDrop
    });
  } catch (error) {
    console.error('提交应用题答案错误:', error);
    res.status(500).json({ error: '提交应用题答案失败' });
  }
});

export default router;
