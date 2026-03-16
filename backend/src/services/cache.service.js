// 缓存服务 - 内存缓存 + Redis缓存

// 内存缓存（热数据，快速访问）
const memoryCache = new Map();
const MEMORY_TTL = 10 * 60 * 1000; // 10分钟

// Redis客户端（延迟初始化）
let redisClient = null;
const REDIS_TTL = 7 * 24 * 60 * 60; // 7天（单位：秒）

// 缓存统计
const cacheStats = {
  memoryHits: 0,
  memoryMisses: 0,
  redisHits: 0,
  redisMisses: 0,
  memorySets: 0,
  redisSets: 0
};

/**
 * 初始化Redis客户端
 */
async function initRedis() {
  if (redisClient) return redisClient;

  try {
    const redis = await import('redis');
    redisClient = redis.createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379',
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 10) {
            console.error('[Redis] 重连次数过多，停止重连');
            return new Error('Redis重连失败');
          }
          return retries * 100; // 指数退避
        }
      }
    });

    redisClient.on('error', (err) => {
      console.error('[Redis] 错误:', err.message);
      redisClient = null; // 标记为不可用
    });

    redisClient.on('connect', () => {
      console.log('[Redis] 连接成功');
    });

    await redisClient.connect();
    return redisClient;

  } catch (error) {
    console.error('[Redis] 初始化失败，将仅使用内存缓存:', error.message);
    redisClient = null;
    return null;
  }
}

/**
 * 生成缓存键
 */
export function generateCacheKey(type, params) {
  const parts = [`q:${type}`];

  if (params.grade) parts.push(params.grade);
  if (params.difficulty !== undefined) parts.push(params.difficulty);
  if (params.category) parts.push(params.category);
  if (params.topic) parts.push(params.topic);

  // 添加其他参数的hash
  const otherParams = Object.entries(params)
    .filter(([key]) => !['grade', 'difficulty', 'category', 'topic'].includes(key))
    .sort()
    .map(([k, v]) => `${k}=${v}`)
    .join('&');

  if (otherParams) {
    parts.push(Buffer.from(otherParams).toString('base64').substring(0, 8));
  }

  return parts.join(':');
}

/**
 * 从内存缓存获取
 */
function getFromMemory(key) {
  const item = memoryCache.get(key);

  if (!item) {
    cacheStats.memoryMisses++;
    return null;
  }

  // 检查是否过期
  if (Date.now() > item.expiresAt) {
    memoryCache.delete(key);
    cacheStats.memoryMisses++;
    return null;
  }

  cacheStats.memoryHits++;
  return item.data;
}

/**
 * 设置内存缓存
 */
function setMemory(key, data, ttl = MEMORY_TTL) {
  memoryCache.set(key, {
    data,
    expiresAt: Date.now() + ttl,
    createdAt: Date.now()
  });
  cacheStats.memorySets++;

  // 清理过期缓存（简单实现：每次设置时检查）
  if (memoryCache.size > 1000) {
    cleanExpiredMemoryCache();
  }
}

/**
 * 清理过期的内存缓存
 */
function cleanExpiredMemoryCache() {
  const now = Date.now();
  for (const [key, item] of memoryCache.entries()) {
    if (now > item.expiresAt) {
      memoryCache.delete(key);
    }
  }
}

/**
 * 从Redis获取
 */
async function getFromRedis(key) {
  if (!redisClient) {
    await initRedis();
    if (!redisClient) {
      cacheStats.redisMisses++;
      return null;
    }
  }

  try {
    const data = await redisClient.get(key);
    if (data) {
      cacheStats.redisHits++;
      return JSON.parse(data);
    }
    cacheStats.redisMisses++;
    return null;
  } catch (error) {
    console.error('[Redis] 获取失败:', error.message);
    cacheStats.redisMisses++;
    return null;
  }
}

/**
 * 设置Redis缓存
 */
async function setRedis(key, data, ttl = REDIS_TTL) {
  if (!redisClient) {
    await initRedis();
    if (!redisClient) {
      return false;
    }
  }

  try {
    await redisClient.setEx(key, ttl, JSON.stringify(data));
    cacheStats.redisSets++;
    return true;
  } catch (error) {
    console.error('[Redis] 设置失败:', error.message);
    return false;
  }
}

/**
 * 获取缓存（先内存后Redis）
 */
export async function get(key) {
  // 先查内存缓存
  const memoryData = getFromMemory(key);
  if (memoryData !== null) {
    // 如果内存中有，回填到Redis（可选）
    setRedis(key, memoryData).catch(() => {});
    return { data: memoryData, source: 'memory' };
  }

  // 再查Redis缓存
  const redisData = await getFromRedis(key);
  if (redisData !== null) {
    // 回填到内存缓存
    setMemory(key, redisData);
    return { data: redisData, source: 'redis' };
  }

  return { data: null, source: 'none' };
}

/**
 * 设置缓存（同时设置内存和Redis）
 */
export async function set(key, data, options = {}) {
  const { memoryTTL = MEMORY_TTL, redisTTL = REDIS_TTL } = options;

  // 同时设置内存和Redis
  setMemory(key, data, memoryTTL);
  await setRedis(key, data, redisTTL);

  return true;
}

/**
 * 删除缓存
 */
export async function del(key) {
  memoryCache.delete(key);

  if (redisClient) {
    try {
      await redisClient.del(key);
    } catch (error) {
      console.error('[Redis] 删除失败:', error.message);
    }
  }

  return true;
}

/**
 * 清空所有缓存
 */
export async function clear() {
  memoryCache.clear();

  if (redisClient) {
    try {
      await redisClient.flushDb();
    } catch (error) {
      console.error('[Redis] 清空失败:', error.message);
    }
  }

  return true;
}

/**
 * 获取缓存统计
 */
export function getStats() {
  const memoryHitRate = cacheStats.memoryHits + cacheStats.memoryMisses > 0
    ? (cacheStats.memoryHits / (cacheStats.memoryHits + cacheStats.memoryMisses) * 100).toFixed(2) + '%'
    : 'N/A';

  const redisHitRate = cacheStats.redisHits + cacheStats.redisMisses > 0
    ? (cacheStats.redisHits / (cacheStats.redisHits + cacheStats.redisMisses) * 100).toFixed(2) + '%'
    : 'N/A';

  return {
    memory: {
      size: memoryCache.size,
      hits: cacheStats.memoryHits,
      misses: cacheStats.memoryMisses,
      hitRate: memoryHitRate,
      sets: cacheStats.memorySets
    },
    redis: {
      connected: !!redisClient,
      hits: cacheStats.redisHits,
      misses: cacheStats.redisMisses,
      hitRate: redisHitRate,
      sets: cacheStats.redisSets
    }
  };
}

/**
 * 重置统计
 */
export function resetStats() {
  cacheStats.memoryHits = 0;
  cacheStats.memoryMisses = 0;
  cacheStats.redisHits = 0;
  cacheStats.redisMisses = 0;
  cacheStats.memorySets = 0;
  cacheStats.redisSets = 0;
}

/**
 * 预生成热门题目组合
 */
export async function pregeneratePopularQuestions() {
  const popularConfigs = [
    { type: 'math', grade: 4, difficulty: 1, count: 10 },
    { type: 'math', grade: 4, difficulty: 2, count: 10 },
    { type: 'chinese', grade: 4, difficulty: 1, count: 5 },
    { type: 'english', grade: 4, difficulty: 1, count: 10 }
  ];

  console.log('[缓存] 预生成热门题目组合...');

  // 这里应该调用题目生成服务，但为了避免循环依赖，
  // 实际的预生成逻辑应该在应用启动时由主程序调用
  // 这里只是预留接口

  return popularConfigs;
}

/**
 * 批量获取缓存
 */
export async function getBatch(keys) {
  const results = {};

  for (const key of keys) {
    const { data, source } = await get(key);
    results[key] = { data, source };
  }

  return results;
}

/**
 * 批量设置缓存
 */
export async function setBatch(items, options = {}) {
  const results = {};

  for (const [key, data] of Object.entries(items)) {
    try {
      await set(key, data, options);
      results[key] = true;
    } catch (error) {
      console.error(`[缓存] 批量设置失败 [${key}]:`, error.message);
      results[key] = false;
    }
  }

  return results;
}

/**
 * 关闭Redis连接
 */
export async function close() {
  if (redisClient) {
    try {
      await redisClient.quit();
      redisClient = null;
      console.log('[Redis] 连接已关闭');
    } catch (error) {
      console.error('[Redis] 关闭失败:', error.message);
    }
  }
}

export default {
  get,
  set,
  del,
  clear,
  getStats,
  resetStats,
  generateCacheKey,
  pregeneratePopularQuestions,
  getBatch,
  setBatch,
  close,
  initRedis
};
