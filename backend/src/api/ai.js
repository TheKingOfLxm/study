// AI API 路由 - 新增功能
// 智能出题系统 API

import express from 'express';
import { authenticateToken } from './auth.js';
import {
  generateMathQuestions,
  generateChineseQuestions,
  generateEnglishQuestions,
  generateBatchQuestions,
  validateSingleQuestion,
  analyzeWrongQuestion
} from '../services/question-generator.service.js';
import { getCallStats } from '../services/zhipu.service.js';
import { getStats as getCacheStats } from '../services/cache.service.js';

const router = express.Router();

// ==================== 题目生成 API ====================

/**
 * 生成单道题目
 * POST /api/v1/ai/generate-question
 */
router.post('/generate-question', authenticateToken, async (req, res) => {
  try {
    const { subject, grade, difficulty, type, category, count = 1, useCache = true } = req.body;

    // 参数验证
    if (!subject) {
      return res.status(400).json({
        success: false,
        error: '缺少科目参数'
      });
    }

    if (!['math', 'chinese', 'english'].includes(subject)) {
      return res.status(400).json({
        success: false,
        error: '不支持的科目'
      });
    }

    let questions;

    switch (subject) {
      case 'math':
        questions = await generateMathQuestions({
          grade: grade || 4,
          difficulty: difficulty || 1,
          count,
          questionType: type || 'calculation',
          weakPoints: req.body.weakPoints || [],
          useCache,
          userData: req.body.userData || {}
        });
        break;

      case 'chinese':
        questions = await generateChineseQuestions({
          grade: grade || 4,
          difficulty: difficulty || 1,
          count,
          type: type || 'poem',
          useCache
        });
        break;

      case 'english':
        questions = await generateEnglishQuestions({
          grade: grade || 4,
          difficulty: difficulty || 1,
          count,
          category: category || 'mixed',
          useCache
        });
        break;
    }

    res.json({
      success: true,
      subject,
      questions: Array.isArray(questions) ? questions.slice(0, count) : questions,
      count: Array.isArray(questions) ? Math.min(questions.length, count) : 1,
      generatedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('[AI API] 生成题目失败:', error);
    res.status(500).json({
      success: false,
      error: error.message || '生成题目失败'
    });
  }
});

/**
 * 批量生成题目
 * POST /api/v1/ai/generate-batch
 */
router.post('/generate-batch', authenticateToken, async (req, res) => {
  try {
    const { requests } = req.body;

    // 参数验证
    if (!requests || !Array.isArray(requests)) {
      return res.status(400).json({
        success: false,
        error: '缺少请求数组'
      });
    }

    if (requests.length > 10) {
      return res.status(400).json({
        success: false,
        error: '批量生成最多支持10个请求'
      });
    }

    const results = await generateBatchQuestions(requests);

    res.json({
      success: true,
      results,
      totalRequests: requests.length,
      successful: Object.values(results).filter(r => r.success).length,
      generatedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('[AI API] 批量生成失败:', error);
    res.status(500).json({
      success: false,
      error: error.message || '批量生成失败'
    });
  }
});

/**
 * 验证题目质量
 * POST /api/v1/ai/validate-question
 */
router.post('/validate-question', authenticateToken, async (req, res) => {
  try {
    const { question, subject, grade } = req.body;

    if (!question || !subject) {
      return res.status(400).json({
        success: false,
        error: '缺少必要参数'
      });
    }

    const validation = await validateSingleQuestion(
      question,
      subject,
      grade || 4
    );

    res.json({
      success: true,
      validation,
      validatedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('[AI API] 验证题目失败:', error);
    res.status(500).json({
      success: false,
      error: error.message || '验证题目失败'
    });
  }
});

// ==================== 统计 API ====================

/**
 * 获取AI调用统计
 * GET /api/v1/ai/stats
 */
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const aiStats = getCallStats();
    const cacheStats = getCacheStats();

    res.json({
      success: true,
      stats: {
        ai: aiStats,
        cache: cacheStats
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('[AI API] 获取统计失败:', error);
    res.status(500).json({
      success: false,
      error: error.message || '获取统计失败'
    });
  }
});

// ==================== 错题分析 API ====================

/**
 * 分析错题
 * POST /api/v1/ai/analyze-wrong
 */
router.post('/analyze-wrong', authenticateToken, async (req, res) => {
  try {
    const { question, studentAnswer, correctAnswer, subject, wrongQuestions } = req.body;

    // 支持批量错题分析
    if (wrongQuestions && Array.isArray(wrongQuestions)) {
      // 批量分析模式
      const analyses = [];
      const errorTypes = {};
      const weakPoints = [];
      
      for (const wq of wrongQuestions.slice(0, 5)) { // 最多分析5道
        const analysis = await analyzeWrongQuestion({
          question: wq.question || wq.problem || '未知题目',
          studentAnswer: wq.userAnswer || wq.studentAnswer,
          correctAnswer: wq.correctAnswer,
          subject: subject || '数学'
        });
        
        if (analysis) {
          analyses.push(analysis);
          // 统计错误类型
          const errorType = analysis.errorType || '其他错误';
          errorTypes[errorType] = (errorTypes[errorType] || 0) + 1;
          
          // 收集薄弱点
          if (analysis.weakPoint) {
            weakPoints.push(analysis.weakPoint);
          }
        }
      }

      // 生成综合建议
      const overallAdvice = analyses.length > 0 
        ? '根据错题分析，建议重点复习相关知识点，多做类似练习。'
        : '继续保持，再接再厉！';

      return res.json({
        success: true,
        analyses,
        errorTypes: Object.entries(errorTypes).map(([type, count]) => ({ type, count })),
        weakPoints: [...new Set(weakPoints)],
        overallAdvice,
        recommendations: analyses.flatMap(a => a.suggestions || []).slice(0, 3),
        analyzedAt: new Date().toISOString()
      });
    }

    // 单个错题分析模式
    if (!question || !studentAnswer) {
      return res.status(400).json({
        success: false,
        error: '缺少必要参数'
      });
    }

    const analysis = await analyzeWrongQuestion({
      question,
      studentAnswer,
      correctAnswer,
      subject: subject || '数学'
    });

    if (!analysis) {
      return res.status(500).json({
        success: false,
        error: '分析失败，请稍后重试'
      });
    }

    res.json({
      success: true,
      analysis,
      analyzedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('[AI API] 错题分析失败:', error);
    res.status(500).json({
      success: false,
      error: error.message || '错题分析失败'
    });
  }
});

// ==================== 兼容旧 API ====================

/**
 * 智能出题 - 数学（兼容旧API）
 * POST /api/v1/ai/questions/math
 */
router.post('/questions/math', authenticateToken, async (req, res) => {
  try {
    const options = {
      grade: req.body.grade || 4,
      difficulty: req.body.difficulty || 1,
      count: req.body.count || 10,
      questionType: req.body.questionType || 'calculation',
      weakPoints: req.body.weakPoints || [],
      userData: req.body.userData || {}
    };

    const questions = await generateMathQuestions(options);

    res.json({
      success: true,
      questions,
      count: questions.length
    });
  } catch (error) {
    console.error('[AI API] 生成数学题错误:', error);
    res.status(500).json({ error: '生成数学题失败' });
  }
});

/**
 * 智能出题 - 语文（兼容旧API）
 * POST /api/v1/ai/questions/chinese
 */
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
      count: Array.isArray(questions) ? questions.length : questions.questions?.length || 0
    });
  } catch (error) {
    console.error('[AI API] 生成语文题错误:', error);
    res.status(500).json({ error: '生成语文题失败' });
  }
});

/**
 * 智能出题 - 英语（兼容旧API）
 * POST /api/v1/ai/questions/english
 */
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
    console.error('[AI API] 生成英语题错误:', error);
    res.status(500).json({ error: '生成英语题失败' });
  }
});

// 导出路由
export default router;
