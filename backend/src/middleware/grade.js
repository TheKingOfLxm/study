import { getDatabase } from '../config/database.js';

/**
 * 年级适配中间件
 * 根据用户年级自动过滤和调整内容难度
 */
export async function adaptByGrade(req, res, next) {
  try {
    // 获取用户ID（需要先经过 authenticateToken 中间件）
    if (!req.userId) {
      return next();
    }

    const db = await getDatabase();
    const user = db.prepare('SELECT grade FROM users WHERE id = ?').get(req.userId);

    if (!user) {
      return next();
    }

    // 将年级信息附加到请求对象
    req.userGrade = user.grade || 1;

    // 根据年级设置默认难度
    req.gradeDifficulty = getGradeDifficulty(req.userGrade);

    next();
  } catch (error) {
    console.error('年级适配错误:', error);
    next();
  }
}

/**
 * 获取年级对应的难度等级
 */
function getGradeDifficulty(grade) {
  const gradeMap = {
    1: 1,  // 一年级 -> 难度1
    2: 1,  // 二年级 -> 难度1
    3: 2,  // 三年级 -> 难度2
    4: 2,  // 四年级 -> 难度2
    5: 3,  // 五年级 -> 难度3
    6: 3   // 六年级 -> 难度3
  };
  return gradeMap[grade] || 1;
}

/**
 * 古诗年级过滤器
 */
export function filterPoemsByGrade(req, res, next) {
  const originalJson = res.json.bind(res);

  res.json = function(data) {
    // 如果用户已登录且有年级信息
    if (req.userGrade && data.poems) {
      const maxDifficulty = req.gradeDifficulty;

      // 过滤掉超过年级难度的古诗
      data.poems = data.poems.filter(poem => poem.difficulty <= maxDifficulty);
      data.total = data.poems.length;
    }

    originalJson(data);
  };

  next();
}

/**
 * 数学题年级生成器
 */
export function generateMathByGrade(req, res, next) {
  const originalJson = res.json.bind(res);

  res.json = function(data) {
    // 如果用户已登录且有年级信息
    if (req.userGrade && data.problems) {
      const grade = req.userGrade;

      // 根据年级调整题目参数
      data.problems = data.problems.map(problem => {
        return adjustMathProblemByGrade(problem, grade);
      });
    }

    originalJson(data);
  };

  next();
}

/**
 * 根据年级调整数学题
 */
function adjustMathProblemByGrade(problem, grade) {
  const adjusted = { ...problem };

  // 根据年级调整数字范围
  switch (grade) {
    case 1:
    case 2:
      // 一、二年级：20以内的加减法
      if (adjusted.operation === '+' || adjusted.operation === '-') {
        adjusted.num1 = Math.min(adjusted.num1, 20);
        adjusted.num2 = Math.min(adjusted.num2, 20);
        adjusted.answer = adjusted.operation === '+'
          ? adjusted.num1 + adjusted.num2
          : adjusted.num1 - adjusted.num2;
      }
      break;

    case 3:
    case 4:
      // 三、四年级：100以内的加减法，简单的乘除法
      if (adjusted.operation === '+' || adjusted.operation === '-') {
        adjusted.num1 = Math.min(adjusted.num1, 100);
        adjusted.num2 = Math.min(adjusted.num2, 100);
      } else if (adjusted.operation === '*') {
        adjusted.num1 = Math.min(adjusted.num1, 12);
        adjusted.num2 = Math.min(adjusted.num2, 9);
      }
      break;

    case 5:
    case 6:
      // 五、六年级：更复杂的四则运算
      // 保持原有范围
      break;
  }

  return adjusted;
}

/**
 * 英语单词年级过滤器
 */
export function filterWordsByGrade(req, res, next) {
  const originalJson = res.json.bind(res);

  res.json = function(data) {
    // 如果用户已登录且有年级信息
    if (req.userGrade && data.words) {
      const maxDifficulty = req.gradeDifficulty;

      // 优先显示符合年级难度的单词
      const gradeWords = data.words.filter(word => word.difficulty <= maxDifficulty);
      const otherWords = data.words.filter(word => word.difficulty > maxDifficulty);

      // 将符合年级的单词放在前面
      data.words = [...gradeWords, ...otherWords.slice(0, 5)];
      data.total = data.words.length;
    }

    originalJson(data);
  };

  next();
}

/**
 * 年级难度映射中间件
 * 自动为请求添加难度参数
 */
export function mapGradeToDifficulty(req, res, next) {
  if (req.userGrade && !req.query.difficulty) {
    req.query.difficulty = req.gradeDifficulty.toString();
  }
  next();
}

export default {
  adaptByGrade,
  filterPoemsByGrade,
  generateMathByGrade,
  filterWordsByGrade,
  mapGradeToDifficulty
};
