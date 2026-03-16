// 英语模块提示词

/**
 * 单词例句生成提示词
 */
export function generateWordExamplePrompt(options = {}) {
  const { grade = 4, words = [], difficulty = 1 } = options;

  return {
    system: `你是一位专业的小学英语教师，擅长为${grade}年级学生编写简单易懂的英语例句。`,

    user: `请为以下英语单词生成例句，要求：

【单词列表】
${words.join(', ')}

【要求】
1. 每个单词生成2-3个例句
2. 句子简单易懂，符合${grade}年级水平
3. 句子内容贴近学生日常生活
4. 难度系数为${difficulty}
5. 提供中文翻译

返回JSON格式：
{
  "words": [
    {
      "word": "apple",
      "phonetic": "/ˈæpl/",
      "translation": "苹果",
      "examples": [
        {
          "sentence": "I like to eat apples.",
          "translation": "我喜欢吃苹果。",
          "difficulty": ${difficulty}
        }
      ]
    }
  ]
}`
  };
}

/**
 * 选择题干扰项生成提示词
 */
export function generateDistractorsPrompt(options = {}) {
  const { word, correctAnswer, questionType = 'translation' } = options;

  const typeMap = {
    'translation': '英汉互译',
    'spelling': '单词拼写',
    'grammar': '语法选择',
    'fill_blank': '选词填空'
  };

  return {
    system: `你是一位专业的小学英语教师，擅长设计英语选择题的干扰项（错误选项）。`,

    user: `请为以下题目设计3个干扰项（错误选项），要求：

【题目信息】
- 单词：${word}
- 正确答案：${correctAnswer}
- 题型：${typeMap[questionType]}

【干扰项设计原则】
1. 与正确答案有一定相似性，但有明显区别
2. 常见错误类型：
   - 形近词（拼写相似）
   - 音近词（发音相似）
   - 意思相近但用法不同
   - 常见混淆词
3. 干扰项要有一定的迷惑性，但不能过于困难
4. 适合小学生认知水平

返回JSON格式：
{
  "question": "${questionType === 'translation' ? correctAnswer : word}",
  "correctAnswer": "${correctAnswer}",
  "distractors": [
    {
      "option": "干扰项1",
      "reason": "形近词，容易混淆"
    }
  ]
}`
  };
}

/**
 * 简单对话提示词
 */
export function generateDialoguePrompt(options = {}) {
  const { grade = 4, topic = 'daily_life', difficulty = 1, turns = 4 } = options;

  const topicMap = {
    'greeting': '问候',
    'introduction': '自我介绍',
    'shopping': '购物',
    'weather': '天气',
    'food': '食物',
    'school': '学校生活',
    'hobby': '兴趣爱好',
    'daily_life': '日常生活'
  };

  return {
    system: `你是一位专业的小学英语教师，擅长编写简单实用的英语对话。`,

    user: `请编写一段${topicMap[topic] || topic}主题的英语对话，要求：

【基本要求】
1. 对话轮数：${turns}轮（一问一答为一轮）
2. 难度系数：${difficulty}
3. 适合${grade}年级学生
4. 内容实用，贴近生活

【对话要求】
- 使用简单的词汇和句型
- 对话自然流畅
- 包含常用的表达方式
- 提供中文翻译

返回JSON格式：
{
  "dialogue": [
    {
      "speaker": "A",
      "english": "Hello! How are you?",
      "chinese": "你好！你好吗？"
    },
    {
      "speaker": "B",
      "english": "I'm fine, thank you. And you?",
      "chinese": "我很好，谢谢。你呢？"
    }
  ],
  "vocabulary": [
    {"word": "hello", "translation": "你好"},
    {"word": "fine", "translation": "好的"}
  ],
  "difficulty": ${difficulty}
}`
  };
}

/**
 * 单词拼写题生成提示词
 */
export function generateSpellingPrompt(options = {}) {
  const { grade = 4, difficulty = 1, count = 10, category = 'mixed' } = options;

  const categoryMap = {
    'animal': '动物',
    'food': '食物',
    'color': '颜色',
    'number': '数字',
    'family': '家庭成员',
    'school': '学校用品',
    'mixed': '混合'
  };

  return {
    system: `你是一位专业的小学英语教师，擅长设计单词拼写练习题。`,

    user: `请生成${count}道单词拼写题，类别：${categoryMap[category] || category}，要求：

1. 符合${grade}年级词汇大纲
2. 提供中文意思和首字母提示
3. 难度系数为${difficulty}
4. 包含音标

返回JSON格式：
{
  "questions": [
    {
      "id": 1,
      "category": "${category}",
      "chinese": "苹果",
      "hint": "a",
      "answer": "apple",
      "phonetic": "/ˈæpl/",
      "difficulty": ${difficulty}
    }
  ]
}`
  };
}

/**
 * 语法选择题生成提示词
 */
export function generateGrammarPrompt(options = {}) {
  const { grade = 4, difficulty = 1, count = 5, grammarPoint = 'mixed' } = options;

  const grammarMap = {
    'be_verb': 'be动词',
    'tense': '时态',
    'pronoun': '代词',
    'preposition': '介词',
    'article': '冠词',
    'mixed': '综合语法'
  };

  return {
    system: `你是一位专业的小学英语教师，擅长设计语法选择题。`,

    user: `请生成${count}道语法选择题，语法点：${grammarMap[grammarPoint] || grammarPoint}，要求：

1. 符合${grade}年级语法教学要求
2. 题目考查明确，不模棱两可
3. 难度系数为${difficulty}
4. 提供4个选项

返回JSON格式：
{
  "questions": [
    {
      "id": 1,
      "grammarPoint": "${grammarPoint}",
      "question": "I ___ a student.",
      "options": ["am", "is", "are", "be"],
      "answer": 0,
      "explanation": "主语是I，be动词用am。",
      "difficulty": ${difficulty}
    }
  ]
}`
  };
}

export default {
  generateWordExamplePrompt,
  generateDistractorsPrompt,
  generateDialoguePrompt,
  generateSpellingPrompt,
  generateGrammarPrompt
};
