// 智谱AI服务集成 - 增强版
// 使用智谱AI GLM-4模型进行各种AI任务

import { ZhipuAI } from 'zhipuai';

const ZHIPU_API_KEY = process.env.ZHIPU_API_KEY || '';

// 模型成本配置（每1M tokens价格，单位：元）
const MODEL_COSTS = {
  'glm-4-flash': 0.1,
  'glm-4': 0.5,
  'glm-4-plus': 1.5,
  'glm-4-air': 0.15
};

// 调用统计
const callStats = {
  totalCalls: 0,
  successfulCalls: 0,
  failedCalls: 0,
  totalTokens: 0,
  totalCost: 0,
  byModel: {},
  byDate: {}
};

/**
 * 清理过期统计（保留最近7天）
 */
function cleanOldStats() {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const cutoffDate = sevenDaysAgo.toISOString().split('T')[0];

  Object.keys(callStats.byDate).forEach(date => {
    if (date < cutoffDate) {
      delete callStats.byDate[date];
    }
  });
}

/**
 * 记录API调用统计
 */
function recordCall(model, tokens, success) {
  const today = new Date().toISOString().split('T')[0];

  callStats.totalCalls++;
  if (success) {
    callStats.successfulCalls++;
    callStats.totalTokens += tokens;
    callStats.totalCost += (tokens / 1000000) * MODEL_COSTS[model];
  } else {
    callStats.failedCalls++;
  }

  // 按模型统计
  if (!callStats.byModel[model]) {
    callStats.byModel[model] = { calls: 0, tokens: 0, cost: 0 };
  }
  callStats.byModel[model].calls++;
  if (success) {
    callStats.byModel[model].tokens += tokens;
    callStats.byModel[model].cost += (tokens / 1000000) * MODEL_COSTS[model];
  }

  // 按日期统计
  if (!callStats.byDate[today]) {
    callStats.byDate[today] = { calls: 0, tokens: 0, cost: 0 };
  }
  callStats.byDate[today].calls++;
  if (success) {
    callStats.byDate[today].tokens += tokens;
    callStats.byDate[today].cost += (tokens / 1000000) * MODEL_COSTS[model];
  }

  cleanOldStats();
}

/**
 * 获取调用统计
 */
export function getCallStats() {
  return {
    ...callStats,
    successRate: callStats.totalCalls > 0
      ? (callStats.successfulCalls / callStats.totalCalls * 100).toFixed(2) + '%'
      : 'N/A'
  };
}

/**
 * 重置统计
 */
export function resetCallStats() {
  callStats.totalCalls = 0;
  callStats.successfulCalls = 0;
  callStats.failedCalls = 0;
  callStats.totalTokens = 0;
  callStats.totalCost = 0;
  callStats.byModel = {};
  callStats.byDate = {};
}

/**
 * 创建超时Promise
 */
function createTimeoutPromise(timeoutMs) {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error('请求超时')), timeoutMs);
  });
}

/**
 * 从AI响应中提取JSON
 */
export function extractJSON(content) {
  if (!content) return null;

  // 尝试直接解析
  try {
    return JSON.parse(content);
  } catch (e) {
    // 尝试提取JSON块
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[0]);
      } catch (e2) {
        // 尝试提取数组
        const arrayMatch = content.match(/\[[\s\S]*\]/);
        if (arrayMatch) {
          try {
            return JSON.parse(arrayMatch[0]);
          } catch (e3) {
            return null;
          }
        }
      }
    }
    return null;
  }
}

/**
 * 调用智谱AI API（增强版）
 * @param {Object} options - 调用选项
 * @returns {Promise<Object>} AI响应结果
 */
export async function callZhipuAI(options = {}) {
  const {
    prompt,
    systemPrompt = '',
    temperature = 0.7,
    model = 'glm-4-flash',
    maxTokens = 1024,
    timeout = 5000,
    retryCount = 2,
    responseFormat = 'text' // 'text' or 'json'
  } = options;

  if (!prompt) {
    throw new Error('prompt 不能为空');
  }

  if (!ZHIPU_API_KEY) {
    console.warn('[智谱AI] 未配置API Key，使用模拟响应');
    return simulateAIResponse(prompt);
  }

  const client = new ZhipuAI({
    apiKey: ZHIPU_API_KEY
  });

  let lastError = null;

  // 重试逻辑
  for (let attempt = 0; attempt <= retryCount; attempt++) {
    try {
      const messages = [];
      if (systemPrompt) {
        messages.push({ role: 'system', content: systemPrompt });
      }
      messages.push({ role: 'user', content: prompt });

      const requestOptions = {
        model,
        messages,
        temperature,
        max_tokens: maxTokens
      };

      // 如果要求JSON格式，添加响应格式
      if (responseFormat === 'json') {
        requestOptions.response_format = { type: 'json_object' };
      }

      // 使用Promise.race实现超时控制
      const response = await Promise.race([
        client.chat.completions.create(requestOptions),
        createTimeoutPromise(timeout)
      ]);

      // 计算token使用量
      const tokens = (response.usage?.total_tokens || 0);

      // 记录统计
      recordCall(model, tokens, true);

      console.log(`[智谱AI] 调用成功 - 模型: ${model}, Tokens: ${tokens}, 成本: ¥${(tokens / 1000000 * MODEL_COSTS[model]).toFixed(4)}`);

      return {
        success: true,
        content: response.choices[0].message.content,
        usage: response.usage,
        model
      };

    } catch (error) {
      lastError = error;
      console.error(`[智谱AI] 调用失败 (尝试 ${attempt + 1}/${retryCount + 1}):`, error.message);

      // 如果是超时或网络错误，可以重试
      if (error.message === '请求超时' || error.code === 'ECONNRESET') {
        if (attempt < retryCount) {
          console.log(`[智谱AI] 等待1秒后重试...`);
          await new Promise(resolve => setTimeout(resolve, 1000));
          continue;
        }
      }

      // 其他错误不重试
      break;
    }
  }

  // 所有重试都失败
  recordCall(model, 0, false);
  console.error('[智谱AI] 所有重试失败，使用降级方案');

  return {
    success: false,
    error: lastError?.message || '未知错误',
    fallback: true
  };
}

/**
 * 流式调用（用于对话等场景）
 * @param {Object} options - 调用选项
 * @param {Function} onChunk - 接收流式数据的回调
 * @returns {Promise<void>}
 */
export async function streamZhipuAI(options = {}, onChunk) {
  const {
    prompt,
    systemPrompt = '',
    temperature = 0.7,
    model = 'glm-4-flash',
    timeout = 10000
  } = options;

  if (!prompt) {
    throw new Error('prompt 不能为空');
  }

  if (!ZHIPU_API_KEY) {
    console.warn('[智谱AI] 未配置API Key，使用模拟响应');
    onChunk(simulateAIResponse(prompt));
    return;
  }

  const client = new ZhipuAI({
    apiKey: ZHIPU_API_KEY
  });

  try {
    const messages = [];
    if (systemPrompt) {
      messages.push({ role: 'system', content: systemPrompt });
    }
    messages.push({ role: 'user', content: prompt });

    const stream = await Promise.race([
      client.chat.completions.create({
        model,
        messages,
        temperature,
        stream: true
      }),
      createTimeoutPromise(timeout)
    ]);

    let fullContent = '';
    let totalTokens = 0;

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        fullContent += content;
        onChunk({ content, done: false });
      }
    }

    onChunk({ content: fullContent, done: true });

    // 估算token数（粗略计算：中文字符数*1.5 + 英文单词数）
    totalTokens = Math.ceil((fullContent.match(/[\u4e00-\u9fa5]/g)?.length || 0) * 1.5 +
      (fullContent.match(/[a-zA-Z]+/g)?.length || 0));

    recordCall(model, totalTokens, true);

  } catch (error) {
    console.error('[智谱AI] 流式调用失败:', error);
    recordCall(model, 0, false);
    onChunk({ error: error.message, done: true });
  }
}

/**
 * 模拟AI响应（降级方案）
 */
function simulateAIResponse(prompt) {
  console.log('[智谱AI] 使用模拟响应');

  if (prompt.includes('生成数学题') || prompt.includes('口算题')) {
    return {
      success: true,
      content: JSON.stringify([
        { num1: 15, num2: 8, operation: '+', answer: 23, difficulty: 1 },
        { num1: 25, num2: 12, operation: '-', answer: 13, difficulty: 1 },
        { num1: 6, num2: 7, operation: '×', answer: 42, difficulty: 2 }
      ]),
      fallback: true
    };
  }

  if (prompt.includes('宠物') || prompt.includes('对话')) {
    const responses = [
      '主人你好呀！今天学习了吗？记得要保持好心情哦~',
      '我有点饿了，可以给我喂点好吃的吗？',
      '今天的天气真好，我们一起去学习吧！',
      '你已经很棒了，继续加油哦！我相信你一定能做到的！',
      '学习累了就休息一下吧，劳逸结合效率更高呢~'
    ];
    return {
      success: true,
      content: responses[Math.floor(Math.random() * responses.length)],
      fallback: true
    };
  }

  if (prompt.includes('批改') || prompt.includes('评分')) {
    return {
      success: true,
      content: JSON.stringify({
        score: 85,
        feedback: '答案基本正确，但可以更加详细。建议补充更多例子来说明观点。',
        suggestions: ['可以添加具体的例子', '语言表达可以更流畅', '逻辑结构清晰']
      }),
      fallback: true
    };
  }

  if (prompt.includes('学习报告') || prompt.includes('分析')) {
    return {
      success: true,
      content: JSON.stringify({
        summary: '本周学习表现良好，数学进步明显',
        strengths: ['口算速度提升', '古诗记忆准确', '学习态度积极'],
        improvements: ['英语单词拼写需要加强', '应用题理解能力待提升'],
        suggestions: [
          '建议每天花10分钟练习英语单词',
          '多做应用题提高理解能力',
          '保持当前的学习节奏'
        ],
        encouragement: '你很棒！继续努力，相信你会取得更大的进步！'
      }),
      fallback: true
    };
  }

  return {
    success: true,
    content: '好的，我明白了！',
    fallback: true
  };
}

/**
 * 选择合适的模型
 * @param {string} taskType - 任务类型
 * @param {number} complexity - 复杂度 1-5
 * @returns {string} 模型名称
 */
export function selectModel(taskType = 'default', complexity = 1) {
  // 简单任务使用flash模型（快速且便宜）
  if (complexity <= 2 || taskType === 'chat') {
    return 'glm-4-flash';
  }

  // 中等复杂任务使用标准模型
  if (complexity <= 4) {
    return 'glm-4';
  }

  // 高复杂任务使用plus模型
  return 'glm-4-plus';
}

export default {
  callZhipuAI,
  streamZhipuAI,
  extractJSON,
  getCallStats,
  resetCallStats,
  selectModel
};
