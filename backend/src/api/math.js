import express from 'express';
import { authenticateToken } from './auth.js';
import { getDatabase } from '../config/database.js';

const router = express.Router();

// 生成口算题
router.get('/calculation', authenticateToken, async (req, res) => {
  try {
    const { count = 10, difficulty = 1 } = req.query;

    const problems = [];
    const operations = ['+', '-'];

    if (difficulty >= 2) operations.push('*');
    if (difficulty >= 4) operations.push('/');

    for (let i = 0; i < parseInt(count); i++) {
      const op = operations[Math.floor(Math.random() * operations.length)];
      let num1, num2, answer;

      switch (op) {
        case '+':
          num1 = Math.floor(Math.random() * (difficulty * 10)) + 1;
          num2 = Math.floor(Math.random() * (difficulty * 10)) + 1;
          answer = num1 + num2;
          break;
        case '-':
          num1 = Math.floor(Math.random() * (difficulty * 10)) + 10;
          num2 = Math.floor(Math.random() * num1);
          answer = num1 - num2;
          break;
        case '*':
          num1 = Math.floor(Math.random() * (difficulty * 5)) + 1;
          num2 = Math.floor(Math.random() * 9) + 1;
          answer = num1 * num2;
          break;
        case '/':
          num2 = Math.floor(Math.random() * 9) + 1;
          answer = Math.floor(Math.random() * (difficulty * 5)) + 1;
          num1 = num2 * answer;
          break;
      }

      problems.push({
        id: i + 1,
        num1,
        num2,
        operation: op,
        answer
      });
    }

    res.json({ problems });
  } catch (error) {
    console.error('生成口算题错误:', error);
    res.status(500).json({ error: '生成口算题失败' });
  }
});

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
      VALUES (?, 'math', 'calculation', ?, ?, ?, ?, ?)
    `).run(req.userId, score, isPerfect ? 1 : 0, total * 0.5, expGained);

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
