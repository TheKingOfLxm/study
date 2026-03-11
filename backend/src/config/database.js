import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '../../data/learning.db');
const dataDir = path.join(__dirname, '../../data');

// 确保数据目录存在
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

let db = null;
let SQL = null;
let dbReady = false;

// 初始化数据库（异步）
export async function initDatabase() {
  if (dbReady) return;

  SQL = await initSqlJs();

  // 尝试加载已有数据库
  if (fs.existsSync(dbPath)) {
    try {
      const buffer = fs.readFileSync(dbPath);
      db = new SQL.Database(buffer);
    } catch (e) {
      db = new SQL.Database();
    }
  } else {
    db = new SQL.Database();
  }

  db.run('PRAGMA foreign_keys = ON');

  // 创建所有表
  const tables = [
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      nickname TEXT,
      avatar TEXT DEFAULT 'default.png',
      grade INTEGER DEFAULT 4,
      total_points INTEGER DEFAULT 0,
      level INTEGER DEFAULT 1,
      exp INTEGER DEFAULT 0,
      current_title TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS pets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      pet_type TEXT DEFAULT 'dragon',
      stage INTEGER DEFAULT 1,
      name TEXT DEFAULT '小火龙',
      hunger INTEGER DEFAULT 100,
      happiness INTEGER DEFAULT 100,
      growth INTEGER DEFAULT 0,
      skin_id INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS pet_skins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      rarity TEXT DEFAULT 'common',
      unlock_condition TEXT,
      emoji TEXT,
      image_url TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS titles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      level INTEGER NOT NULL,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      color TEXT DEFAULT '#666'
    )`,
    `CREATE TABLE IF NOT EXISTS user_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      item_type TEXT NOT NULL,
      item_id INTEGER NOT NULL,
      quantity INTEGER DEFAULT 1,
      is_active INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS treasure_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      box_type TEXT NOT NULL,
      reward_type TEXT NOT NULL,
      reward_value TEXT,
      opened_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS exp_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      amount INTEGER NOT NULL,
      reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS poems (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      author TEXT,
      dynasty TEXT,
      content TEXT NOT NULL,
      translation TEXT,
      difficulty INTEGER DEFAULT 1
    )`,
    `CREATE TABLE IF NOT EXISTS idioms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text TEXT NOT NULL UNIQUE,
      pinyin TEXT,
      explanation TEXT,
      example TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS words (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      word TEXT NOT NULL UNIQUE,
      translation TEXT NOT NULL,
      phonetic TEXT,
      example TEXT,
      difficulty INTEGER DEFAULT 1,
      category TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS study_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      subject TEXT,
      type TEXT,
      content_id INTEGER,
      score INTEGER,
      time_spent INTEGER,
      correct INTEGER,
      exp_gained INTEGER DEFAULT 0,
      treasure_dropped INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )`,
    `CREATE TABLE IF NOT EXISTS points (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      amount INTEGER,
      reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )`,
    `CREATE TABLE IF NOT EXISTS badges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      icon TEXT,
      condition_type TEXT,
      condition_value INTEGER,
      points_reward INTEGER,
      rarity TEXT DEFAULT 'common'
    )`,
    `CREATE TABLE IF NOT EXISTS user_badges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      badge_id INTEGER,
      earned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (badge_id) REFERENCES badges(id)
    )`,
    `CREATE TABLE IF NOT EXISTS check_ins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      check_in_date TEXT UNIQUE,
      consecutive_days INTEGER,
      bonus_points INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS weekly_challenges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      week_start TEXT NOT NULL,
      challenge_type TEXT NOT NULL,
      target_value INTEGER NOT NULL,
      points_reward INTEGER NOT NULL,
      title_reward TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS user_challenge_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      challenge_id INTEGER NOT NULL,
      current_value INTEGER DEFAULT 0,
      completed INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(user_id, challenge_id)
    )`
  ];

  tables.forEach(sql => db.run(sql));

  // 保存数据库
  saveDatabase();

  dbReady = true;
  console.log('✅ Database initialized');
}

// 初始化基础数据
export async function seedDatabase() {
  await initDatabase();

  // 检查是否已有数据
  const result = db.exec('SELECT COUNT(*) as count FROM titles');
  if (result[0].values[0][0] > 0) {
    console.log('📊 Database already seeded');
    return;
  }

  // 插入数据
  db.run('INSERT INTO titles (level, name, description, color) VALUES (1, ?, ?, ?)', ['学习萌新', '刚刚开始学习之旅', '#999']);
  db.run('INSERT INTO titles (level, name, description, color) VALUES (5, ?, ?, ?)', ['知识学徒', '正在努力学习中', '#4ECDC4']);
  db.run('INSERT INTO titles (level, name, description, color) VALUES (10, ?, ?, ?)', ['学海小将', '在知识海洋中遨游', '#45B7D1']);
  db.run('INSERT INTO titles (level, name, description, color) VALUES (15, ?, ?, ?)', ['智慧勇士', '用知识武装自己', '#96CEB4']);
  db.run('INSERT INTO titles (level, name, description, color) VALUES (20, ?, ?, ?)', ['学霸大师', '学习的真正高手', '#FFEAA7']);
  db.run('INSERT INTO titles (level, name, description, color) VALUES (25, ?, ?, ?)', ['超级学霸', '无人能敌的学习能力', '#DFE6E9']);
  db.run('INSERT INTO titles (level, name, description, color) VALUES (30, ?, ?, ?)', ['知识传说', '传说中的学习之神', '#FF6B6B']);

  db.run('INSERT INTO pet_skins (name, description, rarity, emoji, image_url) VALUES (?, ?, ?, ?, ?)', ['经典小火龙', '默认皮肤', 'common', '🐉', 'default']);
  db.run('INSERT INTO pet_skins (name, description, rarity, emoji, image_url) VALUES (?, ?, ?, ?, ?)', ['冰霜蓝龙', '冰系皮肤', 'rare', '🧊', 'ice']);
  db.run('INSERT INTO pet_skins (name, description, rarity, emoji, image_url) VALUES (?, ?, ?, ?, ?)', ['黄金龙', '传说皮肤', 'epic', '✨', 'gold']);
  db.run('INSERT INTO pet_skins (name, description, rarity, emoji, image_url) VALUES (?, ?, ?, ?, ?)', ['暗影龙', '暗系皮肤', 'legendary', '🌑', 'shadow']);
  db.run('INSERT INTO pet_skins (name, description, rarity, emoji, image_url) VALUES (?, ?, ?, ?, ?)', ['彩虹龙', '超稀有皮肤', 'mythic', '🌈', 'rainbow']);

  // 勋章
  const badges = [
    ['初来乍到', '完成注册获得', '🌟', 'register', 1, 10, 'common'],
    ['连续打卡3天', '坚持学习3天', '🔥', 'consecutive_days', 3, 50, 'common'],
    ['连续打卡7天', '坚持学习一周', '🏅', 'consecutive_days', 7, 100, 'rare'],
    ['打卡一个月', '坚持学习30天', '👑', 'consecutive_days', 30, 500, 'epic'],
    ['古诗小达人', '背诵10首古诗', '📜', 'poems_count', 10, 100, 'rare'],
    ['口算小能手', '完成100道口算题', '🧮', 'math_count', 100, 100, 'rare'],
    ['单词收集家', '学习50个单词', '📖', 'words_count', 50, 100, 'rare'],
    ['满分王者', '单次测试满分', '💯', 'perfect_score', 1, 50, 'epic']
  ];

  badges.forEach(b => {
    db.run('INSERT INTO badges (name, description, icon, condition_type, condition_value, points_reward, rarity) VALUES (?, ?, ?, ?, ?, ?, ?)', b);
  });

  // 古诗
  const poems = [
    ['静夜思', '李白', '唐', '床前明月光，疑是地上霜。举头望明月，低头思故乡。', '看见月光，思乡之情油然而生。', 1],
    ['春晓', '孟浩然', '唐', '春眠不觉晓，处处闻啼鸟。夜来风雨声，花落知多少。', '春天的早晨，鸟儿啼叫，花儿飘落。', 1],
    ['登鹳雀楼', '王之涣', '唐', '白日依山尽，黄河入海流。欲穷千里目，更上一层楼。', '登高望远，心胸开阔。', 1],
    ['江雪', '柳宗元', '唐', '千山鸟飞绝，万径人踪灭。孤舟蓑笠翁，独钓寒江雪。', '雪景中独自垂钓的老人。', 2],
    ['悯农', '李绅', '唐', '锄禾日当午，汗滴禾下土。谁知盘中餐，粒粒皆辛苦。', '农民种田的辛苦。', 1]
  ];

  poems.forEach(p => {
    db.run('INSERT INTO poems (title, author, dynasty, content, translation, difficulty) VALUES (?, ?, ?, ?, ?, ?)', p);
  });

  // 成语
  const idioms = [
    ['画蛇添足', 'huà shé tiān zú', '做了多余的事，反而不恰当。', '他画蛇添足，多此一举。'],
    ['守株待兔', 'shǒu zhū dài tù', '比喻不主动努力，而存万一的侥幸心理。', '不要守株待兔，要主动努力。'],
    ['亡羊补牢', 'wáng yáng bǔ láo', '出了问题以后想办法补救，可以防止继续受损失。', '亡羊补牢，为时未晚。'],
    ['掩耳盗铃', 'yǎn ěr dào líng', '自己欺骗自己。', '掩耳盗铃是自欺欺人的行为。'],
    ['刻舟求剑', 'kè zhōu qiú jiàn', '比喻拘泥成法，不知道变通。', '不要刻舟求剑，要灵活变通。']
  ];

  idioms.forEach(i => {
    db.run('INSERT INTO idioms (text, pinyin, explanation, example) VALUES (?, ?, ?, ?)', i);
  });

  // 单词
  const words = [
    ['apple', '苹果', '/ˈæpl/', 'I like to eat apples.', 'fruit', 1],
    ['book', '书', '/bʊk/', 'This is my book.', 'object', 1],
    ['cat', '猫', '/kæt/', 'The cat is cute.', 'animal', 1],
    ['dog', '狗', '/dɒɡ/', 'I have a dog.', 'animal', 1],
    ['happy', '快乐', '/ˈhæpi/', 'I am very happy.', 'emotion', 1],
    ['school', '学校', '/skuːl/', 'I go to school every day.', 'place', 1],
    ['teacher', '老师', '/ˈtiːtʃər/', 'She is my teacher.', 'person', 1],
    ['friend', '朋友', '/frend/', 'He is my best friend.', 'person', 1],
    ['water', '水', '/ˈwɔːtər/', 'Please give me some water.', 'drink', 1],
    ['beautiful', '美丽的', '/ˈbjuːtɪfl/', 'The flower is beautiful.', 'adjective', 2]
  ];

  words.forEach(w => {
    db.run('INSERT INTO words (word, translation, phonetic, example, category, difficulty) VALUES (?, ?, ?, ?, ?, ?)', w);
  });

  saveDatabase();
  console.log('🌱 Database seeded with initial data');
}

// 保存数据库到文件
function saveDatabase() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  }
}

// Statement 类 - 兼容 better-sqlite3 接口
class Statement {
  constructor(sql, sqlJsDb) {
    this.sql = sql;
    this.sqlJsDb = sqlJsDb;
    this.parse(sql);
  }

  parse(sql) {
    const upper = sql.toUpperCase().trim();

    // INSERT
    if (upper.startsWith('INSERT')) {
      this.type = 'INSERT';
      const match = sql.match(/INSERT INTO (\w+)\s+\(([^)]+)\)\s+VALUES/i);
      if (match) {
        this.table = match[1];
        this.columns = match[2].split(',').map(c => c.trim());
      }
    }
    // SELECT
    else if (upper.startsWith('SELECT')) {
      this.type = 'SELECT';
      const match = sql.match(/FROM (\w+)/i);
      if (match) this.table = match[1];

      const whereMatch = sql.match(/WHERE (.+?)(?: ORDER BY|LIMIT|$)/i);
      this.whereCondition = whereMatch ? whereMatch[1] : null;

      const orderMatch = sql.match(/ORDER BY (\w+)(?:\s+(ASC|DESC))?/i);
      this.orderBy = orderMatch ? { column: orderMatch[1], dir: (orderMatch[2] || 'ASC').toUpperCase() } : null;

      const limitMatch = sql.match(/LIMIT\s+(\d+)/i);
      this.limit = limitMatch ? parseInt(limitMatch[1]) : null;
    }
    // UPDATE
    else if (upper.startsWith('UPDATE')) {
      this.type = 'UPDATE';
      const match = sql.match(/UPDATE (\w+)\s+SET/i);
      if (match) this.table = match[1];
      this.setParts = sql.substring(sql.toUpperCase().indexOf('SET') + 4).split(/\s+WHERE\s+/i);
    }
    // DELETE
    else if (upper.startsWith('DELETE')) {
      this.type = 'DELETE';
      const match = sql.match(/FROM (\w+)/i);
      if (match) this.table = match[1];
      const whereMatch = sql.match(/WHERE (.+)/i);
      this.whereCondition = whereMatch ? whereMatch[1] : null;
    }
  }

  get(...params) {
    const results = this.all(...params);
    return results[0];
  }

  all(...params) {
    let results = [];

    // 执行查询并替换参数
    let querySql = this.sql;
    let paramIndex = 0;

    // 替换 ? 占位符
    querySql = querySql.replace(/\?/g, () => {
      if (paramIndex < params.length) {
        const val = params[paramIndex++];
        if (typeof val === 'string') {
          return `'${val.replace(/'/g, "''")}'`;
        }
        return val;
      }
      return '?';
    });

    // 执行查询
    const stmtResults = this.sqlJsDb.exec(querySql);

    if (stmtResults.length > 0) {
      const columns = stmtResults[0].columns;
      const values = stmtResults[0].values;

      results = values.map(row => {
        const obj = {};
        columns.forEach((col, i) => {
          obj[col] = row[i];
        });
        return obj;
      });
    }

    // ORDER BY (如果SQL中没有ORDER BY，在这里实现)
    if (this.orderBy && querySql.toUpperCase().indexOf('ORDER BY') === -1) {
      results = [...results].sort((a, b) => {
        const aVal = a[this.orderBy.column];
        const bVal = b[this.orderBy.column];
        const cmp = aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
        return this.orderBy.dir === 'DESC' ? -cmp : cmp;
      });
    }

    // LIMIT (如果SQL中没有LIMIT，在这里实现)
    if (this.limit && querySql.toUpperCase().indexOf('LIMIT') === -1) {
      results = results.slice(0, this.limit);
    }

    return results;
  }

  run(...params) {
    // 替换参数
    let querySql = this.sql;
    let paramIndex = 0;

    querySql = querySql.replace(/\?/g, () => {
      if (paramIndex < params.length) {
        const val = params[paramIndex++];
        if (typeof val === 'string') {
          return `'${val.replace(/'/g, "''")}'`;
        }
        return val;
      }
      return '?';
    });

    // 执行
    this.sqlJsDb.run(querySql);

    // 获取插入的ID（对于INSERT语句）
    if (this.type === 'INSERT') {
      const lastId = this.sqlJsDb.exec('SELECT last_insert_rowid() as id')[0].values[0][0];
      saveDatabase();
      return { lastInsertRowid: lastId };
    }

    saveDatabase();
    return {};
  }
}

// 数据库主类
class Database {
  prepare(sql) {
    return new Statement(sql, db);
  }

  exec(sql) {
    const result = db.exec(sql);
    return result;
  }

  pragma(str) {
    db.run(`PRAGMA ${str}`);
  }

  // 直接运行SQL
  run(sql, ...params) {
    if (params.length > 0) {
      // 替换参数
      let paramIndex = 0;
      sql = sql.replace(/\?/g, () => {
        if (paramIndex < params.length) {
          const val = params[paramIndex++];
          if (typeof val === 'string') {
            return `'${val.replace(/'/g, "''")}'`;
          }
          return val;
        }
        return '?';
      });
    }
    db.run(sql);
    saveDatabase();
  }
}

// 导出初始化函数和数据库实例
export async function getDatabase() {
  if (!dbReady) {
    await initDatabase();
  }
  return new Database();
}

export default db;
