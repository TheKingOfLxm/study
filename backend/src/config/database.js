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

  // 古诗 - 大幅扩充
  const poems = [
    // 一年级难度
    ['静夜思', '李白', '唐', '床前明月光，疑是地上霜。举头望明月，低头思故乡。', '看见月光，思乡之情油然而生。', 1],
    ['春晓', '孟浩然', '唐', '春眠不觉晓，处处闻啼鸟。夜来风雨声，花落知多少。', '春天的早晨，鸟儿啼叫，花儿飘落。', 1],
    ['悯农', '李绅', '唐', '锄禾日当午，汗滴禾下土。谁知盘中餐，粒粒皆辛苦。', '农民种田的辛苦。', 1],
    ['咏鹅', '骆宾王', '唐', '鹅鹅鹅，曲项向天歌。白毛浮绿水，红掌拨清波。', '描写鹅在水中游动的样子。', 1],
    ['画', '王维', '唐', '远看山有色，近听水无声。春去花还在，人来鸟不惊。', '描绘一幅美丽的山水画。', 1],
    ['草', '白居易', '唐', '离离原上草，一岁一枯荣。野火烧不尽，春风吹又生。', '草的生命力顽强。', 1],
    ['寻隐者不遇', '贾岛', '唐', '松下问童子，言师采药去。只在此山中，云深不知处。', '寻访隐士未遇。', 1],
    ['池上', '白居易', '唐', '小娃撑小艇，偷采白莲回。不解藏踪迹，浮萍一道开。', '小孩偷采莲花的情景。', 1],
    
    // 二年级难度
    ['登鹳雀楼', '王之涣', '唐', '白日依山尽，黄河入海流。欲穷千里目，更上一层楼。', '登高望远，心胸开阔。', 2],
    ['江雪', '柳宗元', '唐', '千山鸟飞绝，万径人踪灭。孤舟蓑笠翁，独钓寒江雪。', '雪景中独自垂钓的老人。', 2],
    ['望庐山瀑布', '李白', '唐', '日照香炉生紫烟，遥看瀑布挂前川。飞流直下三千尺，疑是银河落九天。', '庐山瀑布的壮观景象。', 2],
    ['早发白帝城', '李白', '唐', '朝辞白帝彩云间，千里江陵一日还。两岸猿声啼不住，轻舟已过万重山。', '乘船顺流而下的轻快。', 2],
    ['赠汪伦', '李白', '唐', '李白乘舟将欲行，忽闻岸上踏歌声。桃花潭水深千尺，不及汪伦送我情。', '朋友之间的深厚情谊。', 2],
    ['黄鹤楼送孟浩然之广陵', '李白', '唐', '故人西辞黄鹤楼，烟花三月下扬州。孤帆远影碧空尽，唯见长江天际流。', '送别友人的依依不舍。', 2],
    ['绝句', '杜甫', '唐', '两个黄鹂鸣翠柳，一行白鹭上青天。窗含西岭千秋雪，门泊东吴万里船。', '春天的美好景色。', 2],
    ['山行', '杜牧', '唐', '远上寒山石径斜，白云生处有人家。停车坐爱枫林晚，霜叶红于二月花。', '秋天枫叶的美丽。', 2],
    
    // 三年级难度
    ['望天门山', '李白', '唐', '天门中断楚江开，碧水东流至此回。两岸青山相对出，孤帆一片日边来。', '天门山的雄伟景象。', 3],
    ['饮湖上初晴后雨', '苏轼', '宋', '水光潋滟晴方好，山色空蒙雨亦奇。欲把西湖比西子，淡妆浓抹总相宜。', '西湖的美景。', 3],
    ['惠崇春江晚景', '苏轼', '宋', '竹外桃花三两枝，春江水暖鸭先知。蒌蒿满地芦芽短，正是河豚欲上时。', '早春江边的景色。', 3],
    ['题西林壁', '苏轼', '宋', '横看成岭侧成峰，远近高低各不同。不识庐山真面目，只缘身在此山中。', '从不同角度看事物。', 3],
    ['游山西村', '陆游', '宋', '莫笑农家腊酒浑，丰年留客足鸡豚。山重水复疑无路，柳暗花明又一村。', '乡村的淳朴和美景。', 3],
    ['晓出净慈寺送林子方', '杨万里', '宋', '毕竟西湖六月中，风光不与四时同。接天莲叶无穷碧，映日荷花别样红。', '夏日西湖的荷花美景。', 3],
    ['枫桥夜泊', '张继', '唐', '月落乌啼霜满天，江枫渔火对愁眠。姑苏城外寒山寺，夜半钟声到客船。', '夜晚停船的孤寂。', 3],
    ['清明', '杜牧', '唐', '清明时节雨纷纷，路上行人欲断魂。借问酒家何处有，牧童遥指杏花村。', '清明时节的景象。', 3],
    
    // 四年级难度
    ['春夜喜雨', '杜甫', '唐', '好雨知时节，当春乃发生。随风潜入夜，润物细无声。', '春雨滋润万物。', 4],
    ['江南春', '杜牧', '唐', '千里莺啼绿映红，水村山郭酒旗风。南朝四百八十寺，多少楼台烟雨中。', '江南春天的美景。', 4],
    ['泊船瓜洲', '王安石', '宋', '京口瓜洲一水间，钟山只隔数重山。春风又绿江南岸，明月何时照我还。', '思念家乡。', 4],
    ['秋夜将晓出篱门迎凉有感', '陆游', '宋', '三万里河东入海，五千仞岳上摩天。遗民泪尽胡尘里，南望王师又一年。', '忧国忧民的情怀。', 4],
    ['示儿', '陆游', '宋', '死去元知万事空，但悲不见九州同。王师北定中原日，家祭无忘告乃翁。', '临终前的爱国情怀。', 4],
    ['夏日绝句', '李清照', '宋', '生当作人杰，死亦为鬼雄。至今思项羽，不肯过江东。', '赞颂英雄气概。', 4],
    ['竹石', '郑燮', '清', '咬定青山不放松，立根原在破岩中。千磨万击还坚劲，任尔东西南北风。', '竹子的坚韧品格。', 4],
    ['石灰吟', '于谦', '明', '千锤万凿出深山，烈火焚烧若等闲。粉骨碎身全不怕，要留清白在人间。', '石灰的品格。', 4]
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

  // 单词 - 大幅扩充
  const words = [
    // 基础单词 - 一年级
    ['apple', '苹果', '/ˈæpl/', 'I like to eat apples.', 1, 'fruit'],
    ['book', '书', '/bʊk/', 'This is my book.', 1, 'object'],
    ['cat', '猫', '/kæt/', 'The cat is cute.', 1, 'animal'],
    ['dog', '狗', '/dɒɡ/', 'I have a dog.', 1, 'animal'],
    ['egg', '鸡蛋', '/eɡ/', 'I eat an egg for breakfast.', 1, 'food'],
    ['fish', '鱼', '/fɪʃ/', 'The fish swims in the water.', 1, 'animal'],
    ['girl', '女孩', '/ɡɜːrl/', 'She is a nice girl.', 1, 'person'],
    ['hand', '手', '/hænd/', 'Wash your hands.', 1, 'body'],
    ['ice', '冰', '/aɪs/', 'The ice is cold.', 1, 'nature'],
    ['jump', '跳', '/dʒʌmp/', 'I can jump high.', 1, 'action'],
    
    // 常用单词 - 二年级
    ['happy', '快乐', '/ˈhæpi/', 'I am very happy.', 1, 'emotion'],
    ['school', '学校', '/skuːl/', 'I go to school every day.', 1, 'place'],
    ['teacher', '老师', '/ˈtiːtʃər/', 'She is my teacher.', 1, 'person'],
    ['friend', '朋友', '/frend/', 'He is my best friend.', 1, 'person'],
    ['water', '水', '/ˈwɔːtər/', 'Please give me some water.', 1, 'drink'],
    ['mother', '妈妈', '/ˈmʌðər/', 'My mother loves me.', 1, 'family'],
    ['father', '爸爸', '/ˈfɑːðər/', 'My father is tall.', 1, 'family'],
    ['sister', '姐妹', '/ˈsɪstər/', 'I have a sister.', 1, 'family'],
    ['brother', '兄弟', '/ˈbrʌðər/', 'My brother is funny.', 1, 'family'],
    ['house', '房子', '/haʊs/', 'This is my house.', 1, 'place'],
    
    // 进阶单词 - 三年级
    ['beautiful', '美丽的', '/ˈbjuːtɪfl/', 'The flower is beautiful.', 2, 'adjective'],
    ['computer', '电脑', '/kəmˈpjuːtər/', 'I use a computer.', 2, 'object'],
    ['delicious', '美味的', '/dɪˈlɪʃəs/', 'The cake is delicious.', 2, 'adjective'],
    ['elephant', '大象', '/ˈelɪfənt/', 'The elephant is big.', 2, 'animal'],
    ['favorite', '最喜欢的', '/ˈfeɪvərɪt/', 'Blue is my favorite color.', 2, 'adjective'],
    ['garden', '花园', '/ˈɡɑːrdn/', 'There are flowers in the garden.', 2, 'place'],
    ['hospital', '医院', '/ˈhɑːspɪtl/', 'The doctor works in a hospital.', 2, 'place'],
    ['important', '重要的', '/ɪmˈpɔːrtnt/', 'This is very important.', 2, 'adjective'],
    ['journey', '旅程', '/ˈdʒɜːrni/', 'We had a long journey.', 2, 'noun'],
    ['kitchen', '厨房', '/ˈkɪtʃɪn/', 'Mom cooks in the kitchen.', 2, 'place'],
    
    // 高级单词 - 四年级
    ['adventure', '冒险', '/ədˈventʃər/', 'We had an exciting adventure.', 3, 'noun'],
    ['bicycle', '自行车', '/ˈbaɪsɪkl/', 'I ride my bicycle to school.', 3, 'object'],
    ['celebrate', '庆祝', '/ˈselɪbreɪt/', 'We celebrate birthdays.', 3, 'action'],
    ['dictionary', '字典', '/ˈdɪkʃəneri/', 'Look it up in the dictionary.', 3, 'object'],
    ['environment', '环境', '/ɪnˈvaɪrənmənt/', 'Protect the environment.', 3, 'noun'],
    ['fantastic', '极好的', '/fænˈtæstɪk/', 'That is a fantastic idea!', 3, 'adjective'],
    ['generous', '慷慨的', '/ˈdʒenərəs/', 'She is very generous.', 3, 'adjective'],
    ['homework', '家庭作业', '/ˈhoʊmwɜːrk/', 'I finish my homework.', 3, 'noun'],
    ['imagine', '想象', '/ɪˈmædʒɪn/', 'Imagine you can fly.', 3, 'action'],
    ['knowledge', '知识', '/ˈnɑːlɪdʒ/', 'Knowledge is power.', 3, 'noun'],
    
    // 动物类
    ['lion', '狮子', '/ˈlaɪən/', 'The lion is the king of animals.', 2, 'animal'],
    ['monkey', '猴子', '/ˈmʌŋki/', 'The monkey is climbing the tree.', 2, 'animal'],
    ['rabbit', '兔子', '/ˈræbɪt/', 'The rabbit has long ears.', 1, 'animal'],
    ['tiger', '老虎', '/ˈtaɪɡər/', 'The tiger is strong.', 2, 'animal'],
    ['panda', '熊猫', '/ˈpændə/', 'The panda eats bamboo.', 2, 'animal'],
    ['bird', '鸟', '/bɜːrd/', 'The bird can fly.', 1, 'animal'],
    ['horse', '马', '/hɔːrs/', 'The horse runs fast.', 2, 'animal'],
    ['bear', '熊', '/ber/', 'The bear is sleeping.', 2, 'animal'],
    
    // 食物类
    ['banana', '香蕉', '/bəˈnænə/', 'I like bananas.', 1, 'fruit'],
    ['orange', '橙子', '/ˈɔːrɪndʒ/', 'The orange is sweet.', 1, 'fruit'],
    ['bread', '面包', '/bred/', 'I eat bread for breakfast.', 1, 'food'],
    ['milk', '牛奶', '/mɪlk/', 'Drink your milk.', 1, 'drink'],
    ['rice', '米饭', '/raɪs/', 'We eat rice every day.', 1, 'food'],
    ['chicken', '鸡肉', '/ˈtʃɪkɪn/', 'The chicken is delicious.', 1, 'food'],
    ['vegetable', '蔬菜', '/ˈvedʒtəbl/', 'Eat more vegetables.', 2, 'food'],
    ['chocolate', '巧克力', '/ˈtʃɑːklət/', 'I love chocolate.', 2, 'food'],
    
    // 颜色类
    ['red', '红色', '/red/', 'The apple is red.', 1, 'color'],
    ['blue', '蓝色', '/bluː/', 'The sky is blue.', 1, 'color'],
    ['green', '绿色', '/ɡriːn/', 'The grass is green.', 1, 'color'],
    ['yellow', '黄色', '/ˈjeloʊ/', 'The banana is yellow.', 1, 'color'],
    ['black', '黑色', '/blæk/', 'The cat is black.', 1, 'color'],
    ['white', '白色', '/waɪt/', 'The snow is white.', 1, 'color'],
    ['purple', '紫色', '/ˈpɜːrpl/', 'I like purple flowers.', 2, 'color'],
    ['pink', '粉色', '/pɪŋk/', 'The dress is pink.', 2, 'color'],
    
    // 数字类
    ['one', '一', '/wʌn/', 'I have one book.', 1, 'number'],
    ['two', '二', '/tuː/', 'I have two hands.', 1, 'number'],
    ['three', '三', '/θriː/', 'There are three apples.', 1, 'number'],
    ['four', '四', '/fɔːr/', 'I am four years old.', 1, 'number'],
    ['five', '五', '/faɪv/', 'Give me five!', 1, 'number'],
    ['ten', '十', '/ten/', 'I have ten fingers.', 1, 'number'],
    ['hundred', '一百', '/ˈhʌndrəd/', 'One hundred students.', 2, 'number'],
    ['thousand', '一千', '/ˈθaʊznd/', 'One thousand books.', 3, 'number']
  ];

  words.forEach(w => {
    db.run('INSERT INTO words (word, translation, phonetic, example, difficulty, category) VALUES (?, ?, ?, ?, ?, ?)', w);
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
          if (val === null || val === undefined) {
            return 'NULL';
          }
          if (typeof val === 'string') {
            // 转义单引号和反斜杠
            const escaped = val
              .replace(/\\/g, '\\\\')
              .replace(/'/g, "''")
              .replace(/\n/g, '\\n')
              .replace(/\r/g, '\\r')
              .replace(/\t/g, '\\t');
            return `'${escaped}'`;
          }
          if (typeof val === 'boolean') {
            return val ? '1' : '0';
          }
          return String(val);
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
