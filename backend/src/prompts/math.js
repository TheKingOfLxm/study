// 数学模块提示词

/**
 * 口算题生成提示词（个性化）
 */
export function generateCalculationPrompt(options = {}) {
  const {
    grade = 4,
    difficulty = 1,
    count = 10,
    operationTypes = ['+', '-', '×', '÷'],
    weakPoints = [],
    personalData = {}
  } = options;

  // 根据薄弱知识点调整提示词
  let focusArea = '';
  if (weakPoints.length > 0) {
    focusArea = `特别注意学生在以下方面的薄弱环节：${weakPoints.join('、')}`;
  }

  // 根据历史数据个性化难度
  let adjustInfo = '';
  if (personalData.accuracyRate !== undefined) {
    if (personalData.accuracyRate < 0.6) {
      adjustInfo = '学生准确率较低，请适当降低题目难度，增加基础题。';
    } else if (personalData.accuracyRate > 0.9) {
      adjustInfo = '学生准确率很高，可以适当增加题目难度和挑战性。';
    }
  }

  return {
    system: `你是一位专业的小学数学教师，精通小学${grade}年级数学教学。
你需要生成个性化的口算练习题，帮助学生提高计算能力。`,

    user: `请为${grade}年级学生生成${count}道口算题，要求：

【基本要求】
1. 涉及运算：${operationTypes.join('、')}
2. 难度系数：${difficulty}（1=基础，2=进阶，3=挑战）
3. 符合${grade}年级教学大纲和认知水平

【个性化调整】
${focusArea}
${adjustInfo}

【题目设计】
- 加减法：根据难度设置数值范围（难度1：20以内，难度2：100以内，难度3：1000以内）
- 乘除法：根据难度设置数值范围（难度1：表内乘除法，难度2：两位数乘一位数，难度3：两位数乘两位数）
- 题目要有一定梯度，避免过于简单或过于困难

返回JSON格式：
{
  "questions": [
    {
      "id": 1,
      "type": "calculation",
      "num1": 15,
      "num2": 8,
      "operation": "+",
      "answer": 23,
      "difficulty": ${difficulty},
      "grade": ${grade}
    }
  ]
}`
  };
}

/**
 * 应用题生成提示词
 */
export function generateWordProblemPrompt(options = {}) {
  const { grade = 4, difficulty = 1, count = 5, topic = 'mixed' } = options;

  const topicMap = {
    'addition_subtraction': '加减法应用',
    'multiplication_division': '乘除法应用',
    'fraction': '分数应用',
    'geometry': '几何图形',
    'time_money': '时间与金钱',
    'mixed': '综合应用'
  };

  return {
    system: `你是一位专业的小学数学教师，擅长设计贴近生活、有趣的数学应用题。`,

    user: `请为${grade}年级学生生成${count}道应用题，主题：${topicMap[topic] || topic}，要求：

1. 题目场景贴近学生生活，有趣味性
2. 语言简洁明了，逻辑清晰
3. 难度系数为${difficulty}
4. 需要多步计算的应用题要注明步骤

返回JSON格式：
{
  "questions": [
    {
      "id": 1,
      "type": "word_problem",
      "category": "${topic}",
      "question": "小明有15块糖，妈妈又给了他8块，他吃掉了5块，现在还剩多少块糖？",
      "steps": ["15 + 8 = 23", "23 - 5 = 18"],
      "answer": 18,
      "unit": "块",
      "explanation": "先算出一共有多少块糖，再减去吃掉的数量。",
      "difficulty": ${difficulty},
      "grade": ${grade}
    }
  ]
}`
  };
}

/**
 * 错题分析提示词
 */
export function generateWrongQuestionAnalysisPrompt(options = {}) {
  const { question, studentAnswer, correctAnswer, subject = '数学' } = options;

  return {
    system: `你是一位经验丰富的小学${subject}老师，擅长分析学生的错误原因，给出针对性的指导。`,

    user: `请分析以下错题，给出详细的分析和建议：

【题目】
${question}

【学生答案】
${studentAnswer}

【正确答案】
${correctAnswer || '（请自行判断）'}

请提供：
1. 错误类型：计算错误、概念错误、理解错误等
2. 错误原因分析：学生为什么会出现这个错误
3. 解题思路：正确的解题方法和步骤
4. 针对性建议：如何帮助学生避免类似错误

返回JSON格式：
{
  "errorType": "计算错误",
  "errorReason": "学生在减法运算中借位出错",
  "correctApproach": "正确的计算步骤是...",
  "suggestions": [
    "建议加强退位减法的练习",
    "可以用竖式计算帮助理解",
    "多做类似的题目巩固"
  ],
  "encouragement": "没关系，找到错误原因就是进步的开始！"
}`
  };
}

/**
 * 知识点诊断提示词
 */
export function generateDiagnosticPrompt(options = {}) {
  const { grade, wrongQuestions, subject = '数学' } = options;

  return {
    system: `你是一位专业的小学${subject}教育专家，擅长通过学生的错题来诊断知识掌握情况。`,

    user: `根据以下${grade}年级学生的错题记录，进行知识诊断：

【错题记录】
${JSON.stringify(wrongQuestions, null, 2)}

请分析：
1. 薄弱知识点：学生在哪些知识点上容易出错
2. 错误模式：是否有系统性或习惯性错误
3. 学习建议：如何针对性地改进

返回JSON格式：
{
  "weakPoints": ["两位数乘法", "分数的通分"],
  "errorPatterns": ["经常忘记进位", "对分数概念理解不清"],
  "recommendations": [
    "重点练习两位数乘一位数的进位乘法",
    "通过画图帮助理解分数概念"
  ],
  "practiceSuggestions": [
    {
      "topic": "两位数乘法",
      "practiceCount": 10,
      "frequency": "每天练习"
    }
  ]
}`
  };
}

export default {
  generateCalculationPrompt,
  generateWordProblemPrompt,
  generateWrongQuestionAnalysisPrompt,
  generateDiagnosticPrompt
};
