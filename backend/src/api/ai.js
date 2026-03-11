import express from 'express';
import { authenticateToken } from './auth.js';
import {
  generateMathQuestions,
  generateChineseQuestions,
  generateEnglishQuestions,
  petDialogue,
  gradeHomework,
  generateLearningReport
} from '../services/zhipu.service.js';

const router = express.Router();

// 智能出题 - 数学
router.post('/questions/math', authenticateToken, async (req, res) => {
  try {
    const options = {
      grade: req.body.grade || 4,
      difficulty: req.body.difficulty || 1,
      count: req.body.count || 10,
      questionType: req.body.questionType || 'calculation',
      weakPoints: req.body.weakPoints || []
    };

    const questions = await generateMathQuestions(options);

    res.json({
      success: true,
      questions,
      count: questions.length
    });
  } catch (error) {
    console.error('AI生成数学题错误:', error);
    res.status(500).json({ error: '生成数学题失败' });
  }
});

// 智能出题 - 语文
router.post('/questions/chinese', authenticateToken, async (req, res) => {
  try {
    const options = {
      grade: req.body.grade || 4,
      difficulty: req.body.difficulty || 1,
      count: req.body.count || 5,
      type: req.body.type || 'poem'
    };

    const questions = await generateChineseQuestions(options);

    res.json({
      success: true,
      questions,
      count: questions.length
    });
  } catch (error) {
    console.error('AI生成语文题错误:', error);
    res.status(500).json({ error: '生成语文题失败' });
  }
});

// 智能出题 - 英语
router.post('/questions/english', authenticateToken, async (req, res) => {
  try {
    const options = {
      grade: req.body.grade || 4,
      difficulty: req.body.difficulty || 1,
      count: req.body.count || 10,
      category: req.body.category || 'mixed'
    };

    const questions = await generateEnglishQuestions(options);

    res.json({
      success: true,
      questions,
      count: questions.length
    });
  } catch (error) {
    console.error('AI生成英语题错误:', error);
    res.status(500).json({ error: '生成英语题失败' });
  }
});

// 宠物AI对话
router.post('/pet/chat', authenticateToken, async (req, res) => {
  try {
    const { message, pet } = req.body;

    if (!message) {
      return res.status(400).json({ error: '请输入消息' });
    }

    // 获取用户数据（用于个性化对话）
    const userData = {
      level: req.body.level,
      totalPoints: req.body.points,
      exp: req.body.exp,
      studyData: req.body.studyData
    };

    const response = await petDialogue(pet || {}, message, userData);

    res.json({
      success: true,
      message: response,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('AI对话错误:', error);
    res.status(500).json({ error: '对话失败' });
  }
});

// AI作业批改
router.post('/homework/grade', authenticateToken, async (req, res) => {
  try {
    const { subject, question, studentAnswer, correctAnswer } = req.body;

    if (!subject || !question || !studentAnswer) {
      return res.status(400).json({ error: '缺少必要参数' });
    }

    const result = await gradeHomework(subject, question, studentAnswer, correctAnswer);

    res.json({
      success: true,
      result
    });
  } catch (error) {
    console.error('AI批改错误:', error);
    res.status(500).json({ error: '批改失败' });
  }
});

// 生成学习报告
router.post('/report/generate', authenticateToken, async (req, res) => {
  try {
    const studyData = req.body;

    if (!studyData) {
      return res.status(400).json({ error: '缺少学习数据' });
    }

    const report = await generateLearningReport(studyData);

    res.json({
      success: true,
      report,
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('生成学习报告错误:', error);
    res.status(500).json({ error: '生成学习报告失败' });
  }
});

export default router;
