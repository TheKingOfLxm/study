// 智谱AI服务集成
// 使用智谱AI GLM-4模型进行各种AI任务

const ZHIPU_API_KEY = process.env.ZHIPU_API_KEY || '';
const ZHIPU_API_URL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';

/**
 * 调用智谱AI API
 * @param {string} prompt - 提示词
 * @param {string} systemPrompt - 系统提示词
 * @param {number} temperature - 温度参数 (0-1)
 * @returns {Promise<string>} AI响应内容
 */
async function callZhipuAI(prompt, systemPrompt = '', temperature = 0.7) {
  if (!ZHIPU_API_KEY) {
    console.warn('未配置智谱AI API Key，使用模拟响应');
    return simulateAIResponse(prompt);
  }

  try {
    const response = await fetch(ZHIPU_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ZHIPU_API_KEY}`
      },
      body: JSON.stringify({
        model: 'glm-4-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt }
        ],
        temperature
      })
    });

    if (!response.ok) {
      throw new Error(`智谱AI API错误: ${response.status}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error('智谱AI调用失败:', error);
    return simulateAIResponse(prompt);
  }
}

/**
 * 模拟AI响应（当没有API Key时）
 */
function simulateAIResponse(prompt) {
  if (prompt.includes('生成数学题') || prompt.includes('口算题')) {
    return JSON.stringify([
      { num1: 15, num2: 8, operation: '+', answer: 23, difficulty: 1 },
      { num1: 25, num2: 12, operation: '-', answer: 13, difficulty: 1 },
      { num1: 6, num2: 7, operation: '×', answer: 42, difficulty: 2 }
    ]);
  }

  if (prompt.includes('宠物') || prompt.includes('对话')) {
    const responses = [
      '主人你好呀！今天学习了吗？记得要保持好心情哦~',
      '我有点饿了，可以给我喂点好吃的吗？',
      '今天的天气真好，我们一起去学习吧！',
      '你已经很棒了，继续加油哦！我相信你一定能做到的！',
      '学习累了就休息一下吧，劳逸结合效率更高呢~'
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }

  if (prompt.includes('批改') || prompt.includes('评分')) {
    return JSON.stringify({
      score: 85,
      feedback: '答案基本正确，但可以更加详细。建议补充更多例子来说明观点。',
      suggestions: ['可以添加具体的例子', '语言表达可以更流畅', '逻辑结构清晰']
    });
  }

  if (prompt.includes('学习报告') || prompt.includes('分析')) {
    return JSON.stringify({
      summary: '本周学习表现良好，数学进步明显',
      strengths: ['口算速度提升', '古诗记忆准确', '学习态度积极'],
      improvements: ['英语单词拼写需要加强', '应用题理解能力待提升'],
      suggestions: [
        '建议每天花10分钟练习英语单词',
        '多做应用题提高理解能力',
        '保持当前的学习节奏'
      ],
      encouragement: '你很棒！继续努力，相信你会取得更大的进步！'
    });
  }

  return '好的，我明白了！';
}

/**
 * AI智能出题 - 数学
 * @param {Object} options - 出题选项
 * @returns {Promise<Array>} 题目列表
 */
export async function generateMathQuestions(options = {}) {
  const {
    grade = 4,           // 年级
    difficulty = 1,      // 难度 1-3
    count = 10,          // 题目数量
    questionType = 'calculation', // 题型: calculation, word_problem, mixed
    weakPoints = []      // 薄弱知识点
  } = options;

  const systemPrompt = `你是一个专业的小学数学教师，擅长为${grade}年级学生出题。
请根据学生的薄弱知识点${weakPoints.join('、')}，生成适合的数学题目。
题目难度：${difficulty}（1=简单，2=中等，3=困难）`;

  const prompt = `请生成${count}道${questionType === 'calculation' ? '口算题' : questionType === 'word_problem' ? '应用题' : '混合题型'}。
要求：
1. 符合${grade}年级教学大纲
2. 难度系数为${difficulty}
3. 题目要有一定梯度
4. 返回JSON格式，包含题目、答案、解析

对于口算题，返回格式：
[
  {"num1": 15, "num2": 8, "operation": "+", "answer": 23, "difficulty": 1},
  ...
]

对于应用题，返回格式：
[
  {"id": 1, "question": "题目内容", "answer": "数字答案", "explanation": "解题思路", "difficulty": 1},
  ...
]`;

  const response = await callZhipuAI(prompt, systemPrompt, 0.8);

  try {
    // 尝试解析JSON响应
    const jsonMatch = response.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return JSON.parse(response);
  } catch (e) {
    console.error('AI题目解析失败，使用默认题目');
    return getDefaultMathQuestions(count, difficulty);
  }
}

/**
 * AI智能出题 - 语文
 */
export async function generateChineseQuestions(options = {}) {
  const { grade = 4, difficulty = 1, count = 5, type = 'poem' } = options;

  const systemPrompt = `你是一个专业的小学语文教师，擅长为${grade}年级学生出题。`;

  let prompt = '';
  if (type === 'poem') {
    prompt = `请生成${count}道古诗相关的练习题，包括：
1. 诗句默写填空
2. 诗句理解选择
3. 作者朝代匹配

题目难度：${difficulty}

返回JSON格式：
[
  {"type": "fill_blank", "poem": "静夜思", "content": "___明月光，疑___地上霜", "answer": "床前/是"},
  {"type": "choice", "question": "\"春眠不觉晓\"的下一句是？", "options": ["处处闻啼鸟", "夜来风雨声"], "answer": 0},
  ...
]`;
  } else if (type === 'idiom') {
    prompt = `请生成${count}道成语练习题，包括：
1. 成语填空
2. 成语解释选择
3. 成语应用场景

返回JSON格式：
[
  {"idiom": "画蛇___", "answer": "添足", "explanation": "做了多余的事"},
  ...
]`;
  }

  const response = await callZhipuAI(prompt, systemPrompt, 0.8);

  try {
    const jsonMatch = response.match(/\[[\s\S]*\]/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
    return JSON.parse(response);
  } catch (e) {
    return getDefaultChineseQuestions(count, type);
  }
}

/**
 * AI智能出题 - 英语
 */
export async function generateEnglishQuestions(options = {}) {
  const { grade = 4, difficulty = 1, count = 10, category = 'mixed' } = options;

  const systemPrompt = `你是一个专业的小学英语教师，擅长为${grade}年级学生出题。`;

  const prompt = `请生成${count}道英语练习题，类别：${category}。
包括：单词拼写、英汉互译、选词填空等。

返回JSON格式：
[
  {"word": "apple", "translation": "苹果", "phonetic": "/ˈæpl/", "example": "I like to eat apples.", "type": "spelling"},
  ...
]`;

  const response = await callZhipuAI(prompt, systemPrompt, 0.8);

  try {
    const jsonMatch = response.match(/\[[\s\S]*\]/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
    return JSON.parse(response);
  } catch (e) {
    return getDefaultEnglishQuestions(count);
  }
}

/**
 * 宠物AI对话
 * @param {Object} pet - 宠物信息
 * @param {string} userInput - 用户输入
 * @param {Object} user - 用户信息（学习数据）
 * @returns {Promise<string>} 宠物回复
 */
export async function petDialogue(pet, userInput, user = {}) {
  const { stage = 1, hunger = 100, happiness = 100, name = '小火龙' } = pet;
  const { level = 1, totalPoints = 0, exp = 0 } = user;

  // 根据宠物阶段决定对话风格
  const stageNames = ['', '龙蛋宝宝', '火焰幼龙', '成长火龙', '烈焰龙', '炎龙骑士', '远古炎龙皇'];
  const stageName = stageNames[Math.min(stage, 6)];

  const systemPrompt = `你是"${name}"，一只${stageName}。你是学生的学习伙伴宠物。
当前状态：
- 饱食度：${hunger}%
- 开心度：${happiness}%
- 主人等级：${level}级

对话特点：
- ${stage <= 2 ? '说话可爱，使用叠词和表情符号' : stage <= 4 ? '活泼开朗，鼓励主人学习' : '成熟稳重，能给出学习建议'}
- ${hunger < 30 ? '你现在很饿，会暗示主人给你喂食' : hunger >= 80 ? '你很开心，充满活力' : '状态一般'}
- ${happiness < 30 ? '你现在有点不开心，希望主人陪玩' : happiness >= 80 ? '你非常开心，会主动鼓励主人' : '心情还行'}
- 回复要简短，不超过50字`;

  // 添加学习数据上下文
  const contextPrompt = user.studyData
    ? `\n主人最近学习情况：\n${JSON.stringify(user.studyData, null, 2)}`
    : '';

  const prompt = `主人说："${userInput}"\n${contextPrompt}

请用符合你角色特点的方式回复主人。如果是学习相关的问题，要给出鼓励或建议。`;

  return await callZhipuAI(prompt, systemPrompt, 0.9);
}

/**
 * AI作业批改
 * @param {string} subject - 科目
 * @param {string} question - 题目
 * @param {string} studentAnswer - 学生答案
 * @param {string} correctAnswer - 正确答案（参考）
 * @returns {Promise<Object>} 批改结果
 */
export async function gradeHomework(subject, question, studentAnswer, correctAnswer = '') {
  const systemPrompt = `你是一位经验丰富的小学老师，擅长批改${subject}作业。
请客观公正地评价学生的答案，给出详细的反馈和改进建议。`;

  const prompt = `【科目】${subject}
【题目】${question}
【学生答案】${studentAnswer}
${correctAnswer ? `【参考答案】${correctAnswer}` : ''}

请对学生的答案进行评分（满分100分），并给出：
1. 得分
2. 详细的反馈意见
3. 具体的改进建议
4. 鼓励的话语

返回JSON格式：
{
  "score": 85,
  "feedback": "答案基本正确，...",
  "suggestions": ["建议1", "建议2"],
  "encouragement": "你做得很好！..."
}`;

  const response = await callZhipuAI(prompt, systemPrompt, 0.5);

  try {
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
    return JSON.parse(response);
  } catch (e) {
    return {
      score: 75,
      feedback: '答案提交成功，继续加油！',
      suggestions: ['可以更详细一些', '注意字迹工整'],
      encouragement: '你很棒，继续努力！'
    };
  }
}

/**
 * 生成学习报告
 * @param {Object} studyData - 学习数据
 * @returns {Promise<Object>} 学习报告
 */
export async function generateLearningReport(studyData) {
  const {
    userId,
    username,
    period = 'week', // week, month
    subjectScores = {},
    totalStudyTime = 0,
    weakPoints = [],
    strongPoints = []
  } = studyData;

  const systemPrompt = `你是一位专业的小学教育分析师，擅长根据学生的学习数据生成个性化的学习报告。
报告要：
1. 客观分析学习情况
2. 指出优势和不足
3. 给出具体可行的建议
4. 语言要鼓励性，适合小学生阅读`;

  const prompt = `请为以下学生生成学习报告：

【学生信息】
姓名：${username}
统计周期：${period === 'week' ? '本周' : '本月'}
总学习时长：${Math.round(totalStudyTime)}分钟

【各科成绩】
${Object.entries(subjectScores).map(([subj, score]) => `- ${subj}：${score}分`).join('\n')}

【优势领域】
${strongPoints.join('、')}

【需要加强】
${weakPoints.join('、')}

请生成一份包含以下内容的报告：
1. 总体评价（一段话总结）
2. 各科分析（每个科目的具体情况）
3. 优势肯定（表扬具体表现好的方面）
4. 改进建议（针对薄弱点的具体建议，3-5条）
5. 鼓励寄语（激励的话语）

返回JSON格式：
{
  "summary": "总体评价...",
  "subjectAnalysis": {"语文": "...", "数学": "...", "英语": "..."},
  "strengths": ["优势1", "优势2"],
  "improvements": ["建议1", "建议2", "建议3"],
  "encouragement": "你真棒！..."
}`;

  const response = await callZhipuAI(prompt, systemPrompt, 0.7);

  try {
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
    return JSON.parse(response);
  } catch (e) {
    return {
      summary: `${period === 'week' ? '本周' : '本月'}学习表现良好，继续加油！`,
      subjectAnalysis: {
        语文: '学习认真，古诗掌握不错',
        数学: '计算能力有进步',
        英语: '单词记忆需要加强'
      },
      strengths: ['学习态度积极', '古诗背诵流利'],
      improvements: ['多做应用题', '加强英语练习'],
      encouragement: '你很棒！继续努力，相信你会取得更大的进步！'
    };
  }
}

// 默认题目（当AI不可用时）
function getDefaultMathQuestions(count, difficulty) {
  const questions = [];
  for (let i = 0; i < count; i++) {
    const operations = ['+', '-'];
    if (difficulty >= 2) operations.push('×');
    const op = operations[Math.floor(Math.random() * operations.length)];
    let num1, num2, answer;

    const max = difficulty * 20;
    if (op === '+') {
      num1 = Math.floor(Math.random() * max) + 1;
      num2 = Math.floor(Math.random() * max) + 1;
      answer = num1 + num2;
    } else if (op === '-') {
      num1 = Math.floor(Math.random() * max) + 10;
      num2 = Math.floor(Math.random() * num1);
      answer = num1 - num2;
    } else {
      num1 = Math.floor(Math.random() * 10) + 1;
      num2 = Math.floor(Math.random() * 9) + 1;
      answer = num1 * num2;
    }

    questions.push({ id: i + 1, num1, num2, operation: op, answer, difficulty });
  }
  return questions;
}

function getDefaultChineseQuestions(count, type) {
  if (type === 'poem') {
    return [
      { type: 'fill_blank', poem: '静夜思', content: '___明月光，疑___地上霜', answer: ['床前', '是'] },
      { type: 'choice', question: '"春晓"的作者是谁？', options: ['李白', '孟浩然', '杜甫'], answer: 1 }
    ];
  }
  return [
    { idiom: '画蛇___', answer: '添足', explanation: '做了多余的事' }
  ];
}

function getDefaultEnglishQuestions(count) {
  return [
    { word: 'apple', translation: '苹果', phonetic: '/ˈæpl/', example: 'I like apples.', type: 'spelling' },
    { word: 'book', translation: '书', phonetic: '/bʊk/', example: 'This is my book.', type: 'translation' }
  ];
}

export default {
  callZhipuAI,
  generateMathQuestions,
  generateChineseQuestions,
  generateEnglishQuestions,
  petDialogue,
  gradeHomework,
  generateLearningReport
};
