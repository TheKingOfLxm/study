// 语文模块提示词

/**
 * 古诗默写题生成提示词
 */
export function generatePoemPrompt(options = {}) {
  const { grade = 4, difficulty = 1, count = 5 } = options;

  return {
    system: `你是一位专业的小学语文教师，精通小学${grade}年级的古诗教学。
你需要生成符合${grade}年级教学大纲的古诗默写练习题。
难度系数：${difficulty}（1=简单，2=中等，3=困难）`,

    user: `请生成${count}道古诗默写填空题，要求：

1. 选择符合${grade}年级教学大纲的古诗
2. 每道题给出诗名和部分诗句，空出需要默写的字词
3. 难度系数为${difficulty}：
   - 难度1：空出常见字，上下文提示明显
   - 难度2：空出较难字，需要理解诗意
   - 难度3：空出易错字或生僻字

返回JSON格式：
{
  "questions": [
    {
      "id": 1,
      "type": "poem_fill_blank",
      "title": "古诗默写",
      "poemName": "静夜思",
      "author": "李白",
      "content": "床前___明月光，疑是地上___。举头望明月，___头思故乡。",
      "blanks": ["明", "霜", "低"],
      "answers": ["明", "霜", "低"],
      "difficulty": ${difficulty},
      "grade": ${grade}
    }
  ]
}`
  };
}

/**
 * 成语选择题生成提示词
 */
export function generateIdiomPrompt(options = {}) {
  const { grade = 4, difficulty = 1, count = 5 } = options;

  return {
    system: `你是一位专业的小学语文教师，精通小学${grade}年级的成语教学。
你需要生成符合${grade}年级认知水平的成语练习题。`,

    user: `请生成${count}道成语选择题，要求：

1. 选择适合${grade}年级的常用成语
2. 题型包括：成语填空、成语解释、成语用法
3. 提供4个选项，只有1个正确答案
4. 难度系数为${difficulty}

返回JSON格式：
{
  "questions": [
    {
      "id": 1,
      "type": "idiom_choice",
      "question": "“画蛇添足”的意思是：",
      "options": [
        "画蛇时给蛇画上脚",
        "做了多余的事，反而不好",
        "蛇没有脚",
        "画画要画得像"
      ],
      "answer": 1,
      "explanation": "比喻做了多余的事，非但无益，反而不合适。",
      "difficulty": ${difficulty},
      "grade": ${grade}
    }
  ]
}`
  };
}

/**
 * 填空题生成提示词
 */
export function generateFillBlankPrompt(options = {}) {
  const { grade = 4, difficulty = 1, count = 5, topic = 'mixed' } = options;

  const topicMap = {
    'poem': '古诗相关',
    'idiom': '成语相关',
    'vocabulary': '词汇相关',
    'mixed': '混合题型'
  };

  return {
    system: `你是一位专业的小学语文教师，擅长为${grade}年级学生设计语文填空题。`,

    user: `请生成${count}道语文填空题，主题：${topicMap[topic] || topic}，要求：

1. 符合${grade}年级教学大纲
2. 题目清晰明确，填空处合理
3. 提供足够的上下文提示
4. 难度系数为${difficulty}

返回JSON格式：
{
  "questions": [
    {
      "id": 1,
      "type": "fill_blank",
      "category": "${topic}",
      "question": "春天到了，小草从地下探出头来，那是春天的___吧？",
      "answer": "眼睛",
      "hint": "打一字",
      "difficulty": ${difficulty},
      "grade": ${grade}
    }
  ]
}`
  };
}

/**
 * 阅读理解题生成提示词
 */
export function generateReadingComprehensionPrompt(options = {}) {
  const { grade = 4, difficulty = 1, wordCount = 200 } = options;

  return {
    system: `你是一位专业的小学语文教师，擅长编写阅读理解题。`,

    user: `请生成一篇适合${grade}年级学生的短文（约${wordCount}字），并设计3-5道阅读理解题，要求：

1. 文章内容积极向上，适合小学生
2. 题型包括：细节理解、主旨概括、词句理解
3. 难度系数为${difficulty}

返回JSON格式：
{
  "article": "文章内容...",
  "questions": [
    {
      "id": 1,
      "type": "reading_detail",
      "question": "文章中提到的主要内容是什么？",
      "options": ["选项A", "选项B", "选项C", "选项D"],
      "answer": 0,
      "difficulty": ${difficulty}
    }
  ]
}`
  };
}

export default {
  generatePoemPrompt,
  generateIdiomPrompt,
  generateFillBlankPrompt,
  generateReadingComprehensionPrompt
};
