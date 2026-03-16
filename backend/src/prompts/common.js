// 通用提示词

/**
 * 题目验证提示词
 */
export function generateValidationPrompt(options = {}) {
  const { question, subject, grade } = options;

  return {
    system: `你是一位资深的教学质量检查专家，负责验证题目是否适合相应年级的学生。`,

    user: `请验证以下题目是否符合要求：

【科目】${subject}
【年级】${grade}
【题目】
${JSON.stringify(question, null, 2)}

请从以下方面验证：
1. 难度是否适中（符合${grade}年级水平）
2. 题目是否清晰无歧义
3. 答案是否正确
4. 内容是否适合小学生
5. 是否存在常识性错误

返回JSON格式：
{
  "isValid": true,
  "score": 95,
  "issues": [],
  "suggestions": ["建议补充解题提示"],
  "difficultyLevel": "适中",
  "appropriateGrade": ${grade}
}`
  };
}

/**
 * 难度评估提示词
 */
export function generateDifficultyAssessmentPrompt(options = {}) {
  const { question, subject } = options;

  return {
    system: `你是一位教育测量专家，擅长评估题目的难度等级。`,

    user: `请评估以下题目的难度等级：

【科目】${subject}
【题目】
${typeof question === 'string' ? question : JSON.stringify(question, null, 2)}

请评估：
1. 难度等级（1-5分）
2. 预计正确率
3. 主要考点
4. 学生可能的易错点

返回JSON格式：
{
  "difficulty": 3,
  "difficultyLabel": "中等",
  "expectedAccuracy": 0.65,
  "knowledgePoints": ["考点1", "考点2"],
  "commonErrors": ["易错点1", "易错点2"],
  "reasoning": "评估理由..."
}`
  };
}

/**
 * 题目改写提示词
 */
export function generateRewritePrompt(options = {}) {
  const { originalQuestion, targetDifficulty, instruction = '' } = options;

  return {
    system: `你是一位专业的小学教师，擅长根据不同难度要求改写题目。`,

    user: `请将以下题目改写为难度${targetDifficulty}的题目：

【原题】
${typeof originalQuestion === 'string' ? originalQuestion : JSON.stringify(originalQuestion, null, 2)}

${instruction ? `【改写要求】\n${instruction}` : ''}

请保持题目的核心考点不变，仅调整难度。

返回JSON格式：
{
  "originalDifficulty": 2,
  "newDifficulty": ${targetDifficulty},
  "rewrittenQuestion": "改写后的题目内容",
  "changes": ["改动了什么"],
  "reasoning": "改写理由"
}`
  };
}

/**
 * 知识点提取提示词
 */
export function generateKnowledgePointExtractionPrompt(options = {}) {
  const { question, subject, grade } = options;

  return {
    system: `你是一位课程设计专家，擅长从题目中提取知识点。`,

    user: `请从以下题目中提取知识点：

【科目】${subject}
【年级】${grade}
【题目】
${typeof question === 'string' ? question : JSON.stringify(question, null, 2)}

请提取：
1. 主要知识点
2. 涉及的技能
3. 认知层次（记忆、理解、应用、分析、综合）

返回JSON格式：
{
  "mainKnowledgePoints": ["知识点1", "知识点2"],
  "skills": ["技能1", "技能2"],
  "cognitiveLevel": "应用",
  "relatedConcepts": ["相关概念1"],
  "prerequisites": ["前置知识1"]
}`
  };
}

/**
 * 题目分类提示词
 */
export function generateQuestionCategoryPrompt(options = {}) {
  const { question, subject } = options;

  return {
    system: `你是一位教育分类专家，擅长对题目进行精准分类。`,

    user: `请对以下题目进行分类：

【科目】${subject}
【题目】
${typeof question === 'string' ? question : JSON.stringify(question, null, 2)}

请提供：
1. 题型分类
2. 知识点分类
3. 难度分类
4. 能力分类

返回JSON格式：
{
  "questionType": "选择题",
  "knowledgeCategory": "计算",
  "difficultyCategory": "中等",
  "abilityCategory": "运算能力",
  "tags": ["标签1", "标签2"],
  "confidence": 0.95
}`
  };
}

/**
 * 相似题目推荐提示词
 */
export function generateSimilarQuestionPrompt(options = {}) {
  const { referenceQuestion, count = 3, difficulty = 'same' } = options;

  return {
    system: `你是一位专业的小学教师，擅长设计相似的练习题。`,

    user: `请根据以下参考题目，生成${count}道相似的练习题：

【参考题目】
${typeof referenceQuestion === 'string' ? referenceQuestion : JSON.stringify(referenceQuestion, null, 2)}

【要求】
- 数量：${count}道
- 难度：${difficulty === 'same' ? '与原题相同' : difficulty}
- 保持相同的题型和考查点
- 使用不同的数字或场景

返回JSON格式：
{
  "similarQuestions": [
    {
      "id": 1,
      "question": "题目内容",
      "answer": "答案",
      "similarity": 0.9
    }
  ]
}`
  };
}

export default {
  generateValidationPrompt,
  generateDifficultyAssessmentPrompt,
  generateRewritePrompt,
  generateKnowledgePointExtractionPrompt,
  generateQuestionCategoryPrompt,
  generateSimilarQuestionPrompt
};
