import { getDatabase } from '../config/database.js';

/**
 * 自动收集错题中间件
 * 拦截答题提交，自动收集错题到错题本
 */
export async function autoCollectWrongQuestion(req, res, next) {
  // 只处理POST请求且路径包含 /quiz 或 /submit 的请求
  if (req.method !== 'POST' || (!req.path.includes('/quiz') && !req.path.includes('/submit'))) {
    return next();
  }

  // 需要用户已登录
  if (!req.userId) {
    return next();
  }

  // 保存原始的 res.json 方法
  const originalJson = res.json.bind(res);

  // 重写 res.json 方法
  res.json = function(data) {
    // 异步处理错题收集，不阻塞响应
    processWrongQuestions(req, data).catch(err => {
      console.error('自动收集错题错误:', err);
    });

    // 调用原始方法
    originalJson(data);
  };

  next();
}

/**
 * 处理错题收集
 */
async function processWrongQuestions(req, response) {
  try {
    const db = await getDatabase();
    const userId = req.userId;
    const path = req.path;
    const body = req.body;

    let wrongQuestions = [];

    // 根据不同的接口解析错题
    if (path.includes('/chinese/poems') && path.includes('/quiz')) {
      // 古诗测试
      wrongQuestions = processPoemQuiz(body, response, path);
    } else if (path.includes('/chinese/idioms/quiz')) {
      // 成语测试
      wrongQuestions = processIdiomQuiz(body, response);
    } else if (path.includes('/math/calculation/submit')) {
      // 数学口算
      wrongQuestions = processMathCalculation(body, response);
    } else if (path.includes('/math/word-problems') && path.includes('/submit')) {
      // 数学应用题
      wrongQuestions = processMathWordProblem(body, response, path);
    } else if (path.includes('/english/quiz')) {
      // 英语单词测试
      wrongQuestions = processEnglishQuiz(body, response);
    }

    // 批量插入错题
    for (const question of wrongQuestions) {
      await insertWrongQuestion(db, userId, question);
    }

    console.log(`自动收集了 ${wrongQuestions.length} 道错题`);
  } catch (error) {
    console.error('处理错题收集失败:', error);
  }
}

/**
 * 处理古诗测试错题
 */
function processPoemQuiz(body, response, path) {
  const wrongQuestions = [];
  const poemId = path.match(/\/poems\/(\d+)/)?.[1];

  if (!poemId || !response.poem) {
    return wrongQuestions;
  }

  const poem = response.poem;
  const answers = body.answers || {};

  // 检查标题
  if (answers.title !== poem.title) {
    wrongQuestions.push({
      subject: 'chinese',
      question_type: 'poem_title',
      question_id: poemId,
      question_data: {
        title: '请补全古诗标题',
        poem_title: poem.title,
        author: poem.author,
        content: poem.content.substring(0, 20) + '...'
      },
      user_answer: answers.title || '',
      correct_answer: poem.title
    });
  }

  // 检查作者
  if (answers.author !== poem.author) {
    wrongQuestions.push({
      subject: 'chinese',
      question_type: 'poem_author',
      question_id: poemId,
      question_data: {
        title: '请补全古诗作者',
        poem_title: poem.title,
        content: poem.content.substring(0, 20) + '...'
      },
      user_answer: answers.author || '',
      correct_answer: poem.author
    });
  }

  // 检查内容（如果得分较低）
  if (response.score < 60) {
    wrongQuestions.push({
      subject: 'chinese',
      question_type: 'poem_content',
      question_id: poemId,
      question_data: {
        title: '请背诵古诗',
        poem_title: poem.title,
        author: poem.author,
        dynasty: poem.dynasty
      },
      user_answer: answers.content || '',
      correct_answer: poem.content
    });
  }

  return wrongQuestions;
}

/**
 * 处理成语测试错题
 */
function processIdiomQuiz(body, response) {
  const wrongQuestions = [];
  const answers = body.answers || [];
  const results = response.results || [];

  results.forEach((result, index) => {
    if (!result.isCorrect) {
      const answer = answers[index];
      wrongQuestions.push({
        subject: 'chinese',
        question_type: 'idiom',
        question_id: answer.id,
        question_data: {
          text: result.text,
          type: answer.type
        },
        user_answer: answer.userAnswer || answer.fill || answer.selected || '',
        correct_answer: result.text
      });
    }
  });

  return wrongQuestions;
}

/**
 * 处理数学口算错题
 */
function processMathCalculation(body, response) {
  const wrongQuestions = [];
  const results = response.results || [];

  results.forEach(result => {
    if (!result.isCorrect) {
      wrongQuestions.push({
        subject: 'math',
        question_type: 'calculation',
        question_id: null,
        question_data: {
          num1: result.num1,
          num2: result.num2,
          operation: result.operation
        },
        user_answer: result.userAnswer,
        correct_answer: result.correctAnswer
      });
    }
  });

  return wrongQuestions;
}

/**
 * 处理数学应用题错题
 */
function processMathWordProblem(body, response, path) {
  const wrongQuestions = [];

  if (response.score === 0) {
    const problemId = path.match(/\/word-problems\/(\d+)/)?.[1];

    wrongQuestions.push({
      subject: 'math',
      question_type: 'word_problem',
      question_id: problemId,
      question_data: {
        question: body.question || '应用题'
      },
      user_answer: body.answer || '',
      correct_answer: body.correctAnswer || ''
    });
  }

  return wrongQuestions;
}

/**
 * 处理英语单词测试错题
 */
function processEnglishQuiz(body, response) {
  const wrongQuestions = [];
  const results = response.results || [];

  results.forEach(result => {
    if (!result.isCorrect) {
      wrongQuestions.push({
        subject: 'english',
        question_type: 'word',
        question_id: result.id,
        question_data: {
          word: result.word,
          translation: result.translation
        },
        user_answer: result.userAnswer || '',
        correct_answer: result.translation
      });
    }
  });

  return wrongQuestions;
}

/**
 * 插入错题到数据库
 */
async function insertWrongQuestion(db, userId, question) {
  try {
    // 检查是否已存在相同的错题
    const existing = db.prepare(`
      SELECT * FROM wrong_questions
      WHERE user_id = ? AND subject = ? AND question_type = ?
      AND (question_id = ? OR question_data = ?)
      AND mastered = 0
    `).get(
      userId,
      question.subject,
      question.question_type,
      question.question_id || null,
      JSON.stringify(question.question_data)
    );

    if (existing) {
      // 更新错误次数
      db.prepare(`
        UPDATE wrong_questions
        SET wrong_count = wrong_count + 1,
            updated_at = CURRENT_TIMESTAMP,
            user_answer = ?
        WHERE id = ?
      `).run(question.user_answer, existing.id);
    } else {
      // 插入新错题
      db.prepare(`
        INSERT INTO wrong_questions
        (user_id, subject, question_type, question_id, question_data, user_answer, correct_answer)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        userId,
        question.subject,
        question.question_type,
        question.question_id || null,
        JSON.stringify(question.question_data),
        question.user_answer,
        question.correct_answer
      );
    }
  } catch (error) {
    console.error('插入错题失败:', error);
  }
}

export default autoCollectWrongQuestion;
