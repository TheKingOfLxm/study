// 题目生成服务 - 整合AI和缓存

import { callZhipuAI, extractJSON, selectModel } from './zhipu.service.js';
import { get, set, generateCacheKey } from './cache.service.js';
import * as chinesePrompts from '../prompts/chinese.js';
import * as mathPrompts from '../prompts/math.js';
import * as englishPrompts from '../prompts/english.js';
import * as commonPrompts from '../prompts/common.js';

/**
 * 生成数学题目
 */
export async function generateMathQuestions(options = {}) {
  const {
    grade = 4,
    difficulty = 1,
    count = 10,
    questionType = 'calculation',
    weakPoints = [],
    useCache = true,
    userData = {}
  } = options;

  // 生成缓存键
  const cacheKey = generateCacheKey('math', {
    grade,
    difficulty,
    count,
    questionType,
    weakPoints: weakPoints.join(',')
  });

  // 尝试从缓存获取
  if (useCache) {
    const { data } = await get(cacheKey);
    if (data) {
      console.log('[题目生成] 使用缓存的数学题目');
      return data;
    }
  }

  // 根据题型选择提示词
  let prompt;
  if (questionType === 'calculation') {
    prompt = mathPrompts.generateCalculationPrompt({
      grade,
      difficulty,
      count,
      weakPoints,
      personalData: userData
    });
  } else if (questionType === 'word_problem') {
    prompt = mathPrompts.generateWordProblemPrompt({
      grade,
      difficulty,
      count,
      topic: options.topic || 'mixed'
    });
  } else {
    prompt = mathPrompts.generateCalculationPrompt({
      grade,
      difficulty,
      count,
      weakPoints
    });
  }

  // 选择合适的模型
  const model = selectModel('math_question', difficulty);

  try {
    const response = await callZhipuAI({
      prompt: prompt.user,
      systemPrompt: prompt.system,
      model,
      temperature: 0.7,
      responseFormat: 'json',
      timeout: 8000
    });

    if (!response.success) {
      throw new Error(response.error || 'AI调用失败');
    }

    // 解析JSON
    const result = extractJSON(response.content);
    if (!result || !result.questions) {
      throw new Error('AI返回格式错误');
    }

    // 验证题目质量
    const validatedQuestions = await validateQuestions(result.questions, 'math', grade);

    // 缓存结果
    if (useCache) {
      await set(cacheKey, validatedQuestions, {
        memoryTTL: 10 * 60 * 1000, // 10分钟
        redisTTL: 7 * 24 * 60 * 60  // 7天
      });
    }

    return validatedQuestions;

  } catch (error) {
    console.error('[题目生成] 数学题目生成失败:', error);
    // 返回默认题目作为降级方案
    return getDefaultMathQuestions(count, difficulty, grade);
  }
}

/**
 * 生成语文题目
 */
export async function generateChineseQuestions(options = {}) {
  const {
    grade = 4,
    difficulty = 1,
    count = 5,
    type = 'poem',
    useCache = true
  } = options;

  const cacheKey = generateCacheKey('chinese', {
    grade,
    difficulty,
    count,
    type
  });

  if (useCache) {
    const { data } = await get(cacheKey);
    if (data) {
      console.log('[题目生成] 使用缓存的语文题目');
      return data;
    }
  }

  let prompt;
  switch (type) {
    case 'poem':
      prompt = chinesePrompts.generatePoemPrompt({ grade, difficulty, count });
      break;
    case 'idiom':
      prompt = chinesePrompts.generateIdiomPrompt({ grade, difficulty, count });
      break;
    case 'fill_blank':
      prompt = chinesePrompts.generateFillBlankPrompt({ grade, difficulty, count });
      break;
    case 'reading':
      prompt = chinesePrompts.generateReadingComprehensionPrompt({ grade, difficulty });
      break;
    default:
      prompt = chinesePrompts.generatePoemPrompt({ grade, difficulty, count });
  }

  const model = selectModel('chinese_question', difficulty);

  try {
    const response = await callZhipuAI({
      prompt: prompt.user,
      systemPrompt: prompt.system,
      model,
      temperature: 0.8,
      responseFormat: 'json',
      timeout: 10000
    });

    if (!response.success) {
      throw new Error(response.error || 'AI调用失败');
    }

    const result = extractJSON(response.content);

    // 处理阅读理解的特殊情况
    let questions;
    if (type === 'reading' && result?.questions) {
      questions = {
        article: result.article,
        questions: result.questions
      };
    } else if (result?.questions) {
      questions = result.questions;
    } else {
      throw new Error('AI返回格式错误');
    }

    const validatedQuestions = await validateQuestions(questions, 'chinese', grade);

    if (useCache) {
      await set(cacheKey, validatedQuestions, {
        memoryTTL: 10 * 60 * 1000,
        redisTTL: 7 * 24 * 60 * 60
      });
    }

    return validatedQuestions;

  } catch (error) {
    console.error('[题目生成] 语文题目生成失败:', error);
    return getDefaultChineseQuestions(count, type, grade);
  }
}

/**
 * 生成英语题目
 */
export async function generateEnglishQuestions(options = {}) {
  const {
    grade = 4,
    difficulty = 1,
    count = 10,
    category = 'mixed',
    useCache = true
  } = options;

  const cacheKey = generateCacheKey('english', {
    grade,
    difficulty,
    count,
    category
  });

  if (useCache) {
    const { data } = await get(cacheKey);
    if (data) {
      console.log('[题目生成] 使用缓存的英语题目');
      return data;
    }
  }

  let prompt;
  switch (category) {
    case 'spelling':
      prompt = englishPrompts.generateSpellingPrompt({ grade, difficulty, count });
      break;
    case 'grammar':
      prompt = englishPrompts.generateGrammarPrompt({ grade, difficulty, count });
      break;
    case 'dialogue':
      prompt = englishPrompts.generateDialoguePrompt({ grade, difficulty });
      break;
    default:
      // 混合题型，生成拼写题
      prompt = englishPrompts.generateSpellingPrompt({ grade, difficulty, count, category: 'mixed' });
  }

  const model = selectModel('english_question', difficulty);

  try {
    const response = await callZhipuAI({
      prompt: prompt.user,
      systemPrompt: prompt.system,
      model,
      temperature: 0.7,
      responseFormat: 'json',
      timeout: 8000
    });

    if (!response.success) {
      throw new Error(response.error || 'AI调用失败');
    }

    const result = extractJSON(response.content);
    if (!result || !result.questions) {
      throw new Error('AI返回格式错误');
    }

    const validatedQuestions = await validateQuestions(result.questions, 'english', grade);

    if (useCache) {
      await set(cacheKey, validatedQuestions, {
        memoryTTL: 10 * 60 * 1000,
        redisTTL: 7 * 24 * 60 * 60
      });
    }

    return validatedQuestions;

  } catch (error) {
    console.error('[题目生成] 英语题目生成失败:', error);
    return getDefaultEnglishQuestions(count, grade);
  }
}

/**
 * 验证题目质量
 */
export async function validateQuestions(questions, subject, grade) {
  if (!Array.isArray(questions)) {
    // 如果是阅读理解，返回包含文章和问题的对象
    if (questions.article && questions.questions) {
      return questions;
    }
    return [];
  }

  // 简单验证：检查必需字段
  const validated = questions.filter(q => {
    if (!q) return false;

    // 检查ID
    if (typeof q.id !== 'number') return false;

    // 根据科目检查特定字段
    if (subject === 'math') {
      return typeof q.answer !== 'undefined';
    } else if (subject === 'chinese') {
      return q.question || q.content;
    } else if (subject === 'english') {
      return q.answer && q.question;
    }

    return true;
  });

  return validated;
}

/**
 * 批量生成题目
 */
export async function generateBatchQuestions(requests) {
  const results = {};

  for (const request of requests) {
    const { id, subject, ...options } = request;

    try {
      let questions;
      switch (subject) {
        case 'math':
          questions = await generateMathQuestions(options);
          break;
        case 'chinese':
          questions = await generateChineseQuestions(options);
          break;
        case 'english':
          questions = await generateEnglishQuestions(options);
          break;
        default:
          throw new Error(`未知科目: ${subject}`);
      }

      results[id] = {
        success: true,
        questions,
        count: Array.isArray(questions) ? questions.length : questions.questions?.length || 0
      };

    } catch (error) {
      console.error(`[题目生成] 批量生成失败 [${id}]:`, error);
      results[id] = {
        success: false,
        error: error.message
      };
    }
  }

  return results;
}

/**
 * 验证单道题目
 */
export async function validateSingleQuestion(question, subject, grade) {
  const prompt = commonPrompts.generateValidationPrompt({
    question,
    subject,
    grade
  });

  try {
    const response = await callZhipuAI({
      prompt: prompt.user,
      systemPrompt: prompt.system,
      model: 'glm-4.7-flash',
      temperature: 0.3,
      responseFormat: 'json',
      timeout: 5000
    });

    if (response.success) {
      return extractJSON(response.content);
    }

    return { isValid: true, score: 70, issues: [] };

  } catch (error) {
    console.error('[题目验证] 失败:', error);
    return { isValid: true, score: 60, issues: ['验证失败，默认通过'] };
  }
}

/**
 * 分析错题
 */
export async function analyzeWrongQuestion(options = {}) {
  const { question, studentAnswer, correctAnswer, subject } = options;

  const prompt = mathPrompts.generateWrongQuestionAnalysisPrompt({
    question,
    studentAnswer,
    correctAnswer,
    subject
  });

  try {
    const response = await callZhipuAI({
      prompt: prompt.user,
      systemPrompt: prompt.system,
      model: 'glm-4.7-flash',  // 使用免费模型
      temperature: 0.5,
      responseFormat: 'json',
      timeout: 8000
    });

    if (response.success) {
      return extractJSON(response.content);
    }

    return {
      errorType: '未知错误',
      errorReason: '无法分析',
      correctApproach: '请参考正确答案',
      suggestions: ['多做练习'],
      encouragement: '继续加油！'
    };

  } catch (error) {
    console.error('[错题分析] 失败:', error);
    return null;
  }
}

// ========== 默认题目（降级方案） ==========

function getDefaultMathQuestions(count, difficulty, grade) {
  const questions = [];
  const max = difficulty * 20;

  for (let i = 0; i < count; i++) {
    const operations = ['+', '-'];
    if (difficulty >= 2) operations.push('×');
    if (difficulty >= 3) operations.push('÷');

    const op = operations[Math.floor(Math.random() * operations.length)];
    let num1, num2, answer;

    if (op === '+') {
      num1 = Math.floor(Math.random() * max) + 1;
      num2 = Math.floor(Math.random() * max) + 1;
      answer = num1 + num2;
    } else if (op === '-') {
      num1 = Math.floor(Math.random() * max) + 10;
      num2 = Math.floor(Math.random() * num1);
      answer = num1 - num2;
    } else if (op === '×') {
      num1 = Math.floor(Math.random() * 10) + 1;
      num2 = Math.floor(Math.random() * 9) + 1;
      answer = num1 * num2;
    } else {
      num2 = Math.floor(Math.random() * 9) + 1;
      answer = Math.floor(Math.random() * 10) + 1;
      num1 = num2 * answer;
    }

    questions.push({
      id: i + 1,
      type: 'calculation',
      num1,
      num2,
      operation: op,
      answer,
      difficulty,
      grade
    });
  }

  return questions;
}

function getDefaultChineseQuestions(count, type, grade) {
  const defaults = {
    poem: [
      {
        id: 1,
        type: 'poem_fill_blank',
        title: '古诗默写',
        poemName: '静夜思',
        author: '李白',
        content: '床前___明月光，疑是地上___。',
        blanks: ['明月', '霜'],
        answers: ['明月', '霜'],
        difficulty: 1,
        grade
      }
    ],
    idiom: [
      {
        id: 1,
        type: 'idiom_choice',
        question: '"画蛇添足"的意思是：',
        options: ['画蛇时画上脚', '做了多余的事', '蛇没有脚', '画得好'],
        answer: 1,
        explanation: '比喻做了多余的事。',
        difficulty: 1,
        grade
      }
    ],
    fill_blank: [
      {
        id: 1,
        type: 'fill_blank',
        category: 'general',
        question: '春天到了，小草从地下探出头来，那是春天的___吧？',
        answer: '眉毛',
        hint: '打一身体部位',
        difficulty: 1,
        grade
      }
    ]
  };

  return defaults[type] || defaults.poem;
}

function getDefaultEnglishQuestions(count, grade) {
  const words = [
    { word: 'apple', translation: '苹果', phonetic: '/ˈæpl/' },
    { word: 'book', translation: '书', phonetic: '/bʊk/' },
    { word: 'cat', translation: '猫', phonetic: '/kæt/' },
    { word: 'dog', translation: '狗', phonetic: '/dɒɡ/' },
    { word: 'egg', translation: '蛋', phonetic: '/eɡ/' }
  ];

  return words.slice(0, Math.min(count, words.length)).map((w, i) => ({
    id: i + 1,
    type: 'spelling',
    category: 'general',
    chinese: w.translation,
    hint: w.word[0],
    answer: w.word,
    phonetic: w.phonetic,
    difficulty: 1,
    grade
  }));
}

export default {
  generateMathQuestions,
  generateChineseQuestions,
  generateEnglishQuestions,
  generateBatchQuestions,
  validateSingleQuestion,
  analyzeWrongQuestion,
  validateQuestions
};
