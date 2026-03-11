import express from 'express';
import { authenticateToken } from './auth.js';
import { getDatabase } from '../config/database.js';

const router = express.Router();

// 宠物进化配置 - 使用SVG内嵌，确保图片始终可用
const PET_STAGES = {
  1: {
    name: '龙蛋宝宝',
    minGrowth: 0,
    emoji: '🥚',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="eggGrad" cx="30%" cy="30%">
          <stop offset="0%" style="stop-color:#FFE4E1"/>
          <stop offset="100%" style="stop-color:#FFB6C1"/>
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="120" rx="60" ry="70" fill="url(#eggGrad)" stroke="#FF69B4" stroke-width="3"/>
      <ellipse cx="85" cy="100" rx="8" ry="12" fill="#FFD700" opacity="0.6"/>
      <path d="M70 90 Q60 85 65 75" stroke="#FF69B4" stroke-width="2" fill="none"/>
      <path d="M130 90 Q140 85 135 75" stroke="#FF69B4" stroke-width="2" fill="none"/>
      <circle cx="100" cy="140" r="15" fill="#FF69B4" opacity="0.3"/>
    </svg>`,
    description: '一个小小的龙蛋，等待孵化...',
    color: '#FFB6C1'
  },
  2: {
    name: '火焰幼龙',
    minGrowth: 50,
    emoji: '🐣',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="dragonGrad2" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#FFE4B5"/>
          <stop offset="100%" style="stop-color:#FFA500"/>
        </linearGradient>
      </defs>
      <!-- 身体 -->
      <ellipse cx="100" cy="110" rx="45" ry="35" fill="url(#dragonGrad2)" stroke="#FF8C00" stroke-width="2"/>
      <!-- 头 -->
      <circle cx="100" cy="70" r="30" fill="url(#dragonGrad2)" stroke="#FF8C00" stroke-width="2"/>
      <!-- 眼睛 -->
      <circle cx="88" cy="65" r="8" fill="white"/>
      <circle cx="112" cy="65" r="8" fill="white"/>
      <circle cx="90" cy="67" r="4" fill="#333"/>
      <circle cx="114" cy="67" r="4" fill="#333"/>
      <circle cx="91" cy="65" r="2" fill="white"/>
      <circle cx="115" cy="65" r="2" fill="white"/>
      <!-- 腮红 -->
      <ellipse cx="75" cy="75" rx="8" ry="5" fill="#FF6B6B" opacity="0.4"/>
      <ellipse cx="125" cy="75" rx="8" ry="5" fill="#FF6B6B" opacity="0.4"/>
      <!-- 微笑 -->
      <path d="M90 82 Q100 90 110 82" stroke="#333" stroke-width="2" fill="none" stroke-linecap="round"/>
      <!-- 小翅膀 -->
      <ellipse cx="55" cy="100" rx="15" ry="8" fill="#FFD700" opacity="0.7"/>
      <ellipse cx="145" cy="100" rx="15" ry="8" fill="#FFD700" opacity="0.7"/>
      <!-- 小尾巴 -->
      <path d="M145 120 Q165 110 160 130" stroke="#FF8C00" stroke-width="6" fill="none" stroke-linecap="round"/>
      <!-- 小角 -->
      <path d="M80 45 L75 30" stroke="#FFD700" stroke-width="4" stroke-linecap="round"/>
      <path d="M120 45 L125 30" stroke="#FFD700" stroke-width="4" stroke-linecap="round"/>
    </svg>`,
    description: '刚孵化的小龙，充满好奇心！',
    color: '#FFA500'
  },
  3: {
    name: '成长火龙',
    minGrowth: 150,
    emoji: '🦎',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="dragonGrad3" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#FFD700"/>
          <stop offset="100%" style="stop-color:#FF6347"/>
        </linearGradient>
      </defs>
      <!-- 身体 -->
      <ellipse cx="100" cy="115" rx="50" ry="40" fill="url(#dragonGrad3)" stroke="#FF4500" stroke-width="2"/>
      <!-- 头 -->
      <circle cx="100" cy="65" r="35" fill="url(#dragonGrad3)" stroke="#FF4500" stroke-width="2"/>
      <!-- 眼睛 -->
      <ellipse cx="85" cy="60" rx="10" ry="12" fill="white"/>
      <ellipse cx="115" cy="60" rx="10" ry="12" fill="white"/>
      <circle cx="88" cy="62" r="5" fill="#333"/>
      <circle cx="118" cy="62" r="5" fill="#333"/>
      <circle cx="89" cy="60" r="2" fill="white"/>
      <circle cx="119" cy="60" r="2" fill="white"/>
      <!-- 眉毛 -->
      <path d="M75 50 Q85 45 95 50" stroke="#8B4513" stroke-width="2" fill="none"/>
      <path d="M105 50 Q115 45 125 50" stroke="#8B4513" stroke-width="2" fill="none"/>
      <!-- 鼻子 -->
      <ellipse cx="100" cy="75" rx="4" ry="3" fill="#FF6347"/>
      <!-- 微笑 -->
      <path d="M85 82 Q100 92 115 82" stroke="#333" stroke-width="2" fill="none" stroke-linecap="round"/>
      <!-- 大翅膀 -->
      <path d="M50 95 Q20 70 40 50 Q60 70 50 95" fill="#FFD700" stroke="#FF8C00" stroke-width="2"/>
      <path d="M150 95 Q180 70 160 50 Q140 70 150 95" fill="#FFD700" stroke="#FF8C00" stroke-width="2"/>
      <!-- 尾巴 -->
      <path d="M150 125 Q180 110 175 140 Q185 160 170 155" stroke="#FF4500" stroke-width="8" fill="none" stroke-linecap="round"/>
      <!-- 角 -->
      <path d="M75 35 L65 15" stroke="#FFD700" stroke-width="5" stroke-linecap="round"/>
      <path d="M125 35 L135 15" stroke="#FFD700" stroke-width="5" stroke-linecap="round"/>
      <!-- 脚 -->
      <ellipse cx="70" cy="155" rx="12" ry="8" fill="url(#dragonGrad3)"/>
      <ellipse cx="130" cy="155" rx="12" ry="8" fill="url(#dragonGrad3)"/>
    </svg>`,
    description: '正在快速成长的小火龙！',
    color: '#FF8C00'
  },
  4: {
    name: '烈焰龙',
    minGrowth: 300,
    emoji: '🐉',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="dragonGrad4" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#FF4500"/>
          <stop offset="100%" style="stop-color:#DC143C"/>
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      <!-- 火焰光环 -->
      <circle cx="100" cy="100" r="80" fill="#FF4500" opacity="0.1"/>
      <!-- 身体 -->
      <ellipse cx="100" cy="120" rx="55" ry="45" fill="url(#dragonGrad4)" stroke="#8B0000" stroke-width="2"/>
      <!-- 头 -->
      <circle cx="100" cy="60" r="40" fill="url(#dragonGrad4)" stroke="#8B0000" stroke-width="2"/>
      <!-- 眼睛 -->
      <ellipse cx="82" cy="55" rx="12" ry="14" fill="white"/>
      <ellipse cx="118" cy="55" rx="12" ry="14" fill="white"/>
      <circle cx="85" cy="57" r="6" fill="#FFD700"/>
      <circle cx="121" cy="57" r="6" fill="#FFD700"/>
      <circle cx="86" cy="55" r="3" fill="#333"/>
      <circle cx="122" cy="55" r="3" fill="#333"/>
      <!-- 火焰纹路 -->
      <path d="M85 70 Q100 80 115 70" stroke="#FFD700" stroke-width="2" fill="none" filter="url(#glow)"/>
      <!-- 威严表情 -->
      <path d="M75 45 Q85 40 95 48" stroke="#8B0000" stroke-width="3" fill="none"/>
      <path d="M125 45 Q115 40 105 48" stroke="#8B0000" stroke-width="3" fill="none"/>
      <!-- 嘴巴 -->
      <path d="M85 75 Q100 85 115 75" stroke="#333" stroke-width="2" fill="none" stroke-linecap="round"/>
      <!-- 强壮翅膀 -->
      <path d="M45 100 Q10 60 35 35 Q65 60 45 100" fill="#FF6347" stroke="#8B0000" stroke-width="2"/>
      <path d="M155 100 Q190 60 165 35 Q135 60 155 100" fill="#FF6347" stroke="#8B0000" stroke-width="2"/>
      <!-- 尾巴 -->
      <path d="M155 140 Q195 115 190 150 Q200 180 180 175" stroke="#DC143C" stroke-width="10" fill="none" stroke-linecap="round" filter="url(#glow)"/>
      <!-- 角 -->
      <path d="M70 25 L55 0" stroke="#FFD700" stroke-width="6" stroke-linecap="round"/>
      <path d="M130 25 L145 0" stroke="#FFD700" stroke-width="6" stroke-linecap="round"/>
      <!-- 脚 -->
      <ellipse cx="65" cy="165" rx="15" ry="10" fill="url(#dragonGrad4)"/>
      <ellipse cx="135" cy="165" rx="15" ry="10" fill="url(#dragonGrad4)"/>
      <!-- 火焰装饰 -->
      <circle cx="45" cy="55" r="5" fill="#FFD700" opacity="0.6"/>
      <circle cx="155" cy="55" r="5" fill="#FFD700" opacity="0.6"/>
    </svg>`,
    description: '强大的烈焰龙，火焰能力觉醒！',
    color: '#FF4500'
  },
  5: {
    name: '炎龙骑士',
    minGrowth: 500,
    emoji: '🔥🐉',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="dragonGrad5" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#FF6347"/>
          <stop offset="50%" style="stop-color:#FF4500"/>
          <stop offset="100%" style="stop-color:#8B0000"/>
        </linearGradient>
        <filter id="fireGlow">
          <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      <!-- 火焰光环 -->
      <circle cx="100" cy="100" r="90" fill="#FF4500" opacity="0.15"/>
      <!-- 身体 -->
      <ellipse cx="100" cy="125" rx="60" ry="50" fill="url(#dragonGrad5)" stroke="#4A0000" stroke-width="3"/>
      <!-- 头 -->
      <circle cx="100" cy="55" r="45" fill="url(#dragonGrad5)" stroke="#4A0000" stroke-width="3"/>
      <!-- 眼睛 -->
      <ellipse cx="78" cy="50" rx="14" ry="16" fill="white"/>
      <ellipse cx="122" cy="50" rx="14" ry="16" fill="white"/>
      <circle cx="81" cy="52" r="7" fill="#FFD700" filter="url(#fireGlow)"/>
      <circle cx="125" cy="52" r="7" fill="#FFD700" filter="url(#fireGlow)"/>
      <circle cx="82" cy="50" r="4" fill="#333"/>
      <circle cx="126" cy="50" r="4" fill="#333"/>
      <!-- 鳞片纹理 -->
      <path d="M85 70 L100 75 L115 70" stroke="#FFD700" stroke-width="2" fill="none" opacity="0.5"/>
      <path d="M85 80 L100 85 L115 80" stroke="#FFD700" stroke-width="2" fill="none" opacity="0.5"/>
      <!-- 威严表情 -->
      <path d="M70 35 Q82 28 95 38" stroke="#4A0000" stroke-width="4" fill="none"/>
      <path d="M130 35 Q118 28 105 38" stroke="#4A0000" stroke-width="4" fill="none"/>
      <!-- 嘴巴 -->
      <path d="M82 90 Q100 100 118 90" stroke="#333" stroke-width="2" fill="none" stroke-linecap="round"/>
      <!-- 巨大翅膀 -->
      <path d="M40 105 Q0 50 30 20 Q70 50 40 105" fill="#FF4500" stroke="#4A0000" stroke-width="2"/>
      <path d="M50 100 Q20 60 40 35" stroke="#FFD700" stroke-width="2" fill="none"/>
      <path d="M160 105 Q200 50 170 20 Q130 50 160 105" fill="#FF4500" stroke="#4A0000" stroke-width="2"/>
      <path d="M150 100 Q180 60 160 35" stroke="#FFD700" stroke-width="2" fill="none"/>
      <!-- 尾巴 -->
      <path d="M160 150 Q200 120 195 160 Q210 200 185 195" stroke="#8B0000" stroke-width="12" fill="none" stroke-linecap="round" filter="url(#fireGlow)"/>
      <!-- 角 -->
      <path d="M65 15 L45 -15" stroke="#FFD700" stroke-width="7" stroke-linecap="round"/>
      <path d="M135 15 L155 -15" stroke="#FFD700" stroke-width="7" stroke-linecap="round"/>
      <!-- 脚 -->
      <ellipse cx="60" cy="175" rx="18" ry="12" fill="url(#dragonGrad5)"/>
      <ellipse cx="140" cy="175" rx="18" ry="12" fill="url(#dragonGrad5)"/>
      <!-- 火焰装饰 -->
      <circle cx="35" cy="50" r="6" fill="#FFD700" filter="url(#fireGlow)"/>
      <circle cx="165" cy="50" r="6" fill="#FFD700" filter="url(#fireGlow)"/>
      <circle cx="100" cy="180" r="4" fill="#FFD700" filter="url(#fireGlow)"/>
    </svg>`,
    description: '威武的龙骑士，无可匹敌！',
    color: '#DC143C'
  },
  6: {
    name: '远古炎龙皇',
    minGrowth: 1000,
    emoji: '👑🐉',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="dragonGrad6" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#FFD700"/>
          <stop offset="30%" style="stop-color:#FF6347"/>
          <stop offset="70%" style="stop-color:#DC143C"/>
          <stop offset="100%" style="stop-color:#4A0000"/>
        </linearGradient>
        <filter id="royalGlow">
          <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
        <radialGradient id="auraGrad" cx="50%" cy="50%">
          <stop offset="0%" style="stop-color:#FFD700" stop-opacity="0.3"/>
          <stop offset="100%" style="stop-color:#FFD700" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <!-- 皇家光环 -->
      <circle cx="100" cy="100" r="95" fill="url(#auraGrad)"/>
      <circle cx="100" cy="100" r="85" fill="none" stroke="#FFD700" stroke-width="2" stroke-dasharray="5,5" opacity="0.5"/>
      <!-- 身体 -->
      <ellipse cx="100" cy="130" rx="65" ry="55" fill="url(#dragonGrad6)" stroke="#2A0000" stroke-width="3"/>
      <!-- 头 -->
      <circle cx="100" cy="50" r="50" fill="url(#dragonGrad6)" stroke="#2A0000" stroke-width="3"/>
      <!-- 王冠 -->
      <path d="M55 30 L65 10 L75 25 L85 5 L95 25 L100 0 L105 25 L115 5 L125 25 L135 10 L145 30" fill="#FFD700" stroke="#DAA520" stroke-width="2"/>
      <circle cx="100" cy="5" r="4" fill="#DC143C"/>
      <!-- 眼睛 -->
      <ellipse cx="75" cy="45" rx="15" ry="18" fill="white"/>
      <ellipse cx="125" cy="45" rx="15" ry="18" fill="white"/>
      <circle cx="78" cy="47" r="8" fill="#FFD700" filter="url(#royalGlow)"/>
      <circle cx="128" cy="47" r="8" fill="#FFD700" filter="url(#royalGlow)"/>
      <circle cx="79" cy="45" r="5" fill="#333"/>
      <circle cx="129" cy="45" r="5" fill="#333"/>
      <circle cx="80" cy="43" r="2" fill="white"/>
      <circle cx="130" cy="43" r="2" fill="white"/>
      <!-- 皇家鳞片 -->
      <path d="M80 65 L100 72 L120 65" stroke="#FFD700" stroke-width="2" fill="none" filter="url(#royalGlow)"/>
      <path d="M75 78 L100 85 L125 78" stroke="#FFD700" stroke-width="2" fill="none" filter="url(#royalGlow)"/>
      <path d="M80 90 L100 97 L120 90" stroke="#FFD700" stroke-width="2" fill="none" filter="url(#royalGlow)"/>
      <!-- 威严表情 -->
      <path d="M65 30 Q78 20 93 32" stroke="#2A0000" stroke-width="4" fill="none"/>
      <path d="M135 30 Q122 20 107 32" stroke="#2A0000" stroke-width="4" fill="none"/>
      <!-- 嘴巴 -->
      <path d="M80 102 Q100 115 120 102" stroke="#333" stroke-width="2" fill="none" stroke-linecap="round"/>
      <!-- 皇家翅膀 -->
      <path d="M35 110 Q-10 45 25 10 Q75 40 35 110" fill="#DC143C" stroke="#2A0000" stroke-width="2"/>
      <path d="M40 100 Q5 55 30 25" stroke="#FFD700" stroke-width="2" fill="none"/>
      <path d="M50 95 Q20 60 40 35" stroke="#FFD700" stroke-width="2" fill="none"/>
      <path d="M165 110 Q210 45 175 10 Q125 40 165 110" fill="#DC143C" stroke="#2A0000" stroke-width="2"/>
      <path d="M160 100 Q195 55 170 25" stroke="#FFD700" stroke-width="2" fill="none"/>
      <path d="M150 95 Q180 60 160 35" stroke="#FFD700" stroke-width="2" fill="none"/>
      <!-- 尾巴 -->
      <path d="M165 165 Q210 130 205 175 Q220 220 195 215" stroke="#4A0000" stroke-width="14" fill="none" stroke-linecap="round" filter="url(#royalGlow)"/>
      <!-- 皇家角 -->
      <path d="M60 10 L35 -25" stroke="#FFD700" stroke-width="8" stroke-linecap="round"/>
      <path d="M140 10 L165 -25" stroke="#FFD700" stroke-width="8" stroke-linecap="round"/>
      <!-- 脚 -->
      <ellipse cx="55" cy="185" rx="20" ry="14" fill="url(#dragonGrad6)"/>
      <ellipse cx="145" cy="185" rx="20" ry="14" fill="url(#dragonGrad6)"/>
      <!-- 星星装饰 -->
      <text x="30" y="40" font-size="12" fill="#FFD700" filter="url(#royalGlow)">✦</text>
      <text x="165" y="35" font-size="10" fill="#FFD700" filter="url(#royalGlow)">✦</text>
      <text x="20" y="150" font-size="8" fill="#FFD700" filter="url(#royalGlow)">✦</text>
      <text x="175" y="140" font-size="9" fill="#FFD700" filter="url(#royalGlow)">✦</text>
    </svg>`,
    description: '传说中的龙皇，统治整个龙族！',
    color: '#8B0000'
  }
};

// 获取宠物状态
router.get('/status', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();
    const pet = db.prepare(`
      SELECT * FROM pets WHERE user_id = ?
    `).get(req.userId);

    if (!pet) {
      // 如果没有宠物，创建一个
      db.prepare(`
        INSERT INTO pets (user_id, pet_type, stage, name)
        VALUES (?, 'dragon', 1, '小火龙')
      `).run(req.userId);

      return res.json({
        pet: {
          user_id: req.userId,
          pet_type: 'dragon',
          stage: 1,
          name: '小火龙',
          hunger: 100,
          happiness: 100,
          growth: 0
        },
        stage: PET_STAGES[1]
      });
    }

    // 获取当前阶段信息
    const stage = PET_STAGES[pet.stage];

    // 计算下一阶段所需成长值
    const nextStage = PET_STAGES[pet.stage + 1];
    const progress = nextStage
      ? Math.min(100, ((pet.growth - stage.minGrowth) / (nextStage.minGrowth - stage.minGrowth)) * 100)
      : 100;

    res.json({
      pet: {
        id: pet.id,
        name: pet.name,
        stage: pet.stage,
        hunger: pet.hunger,
        happiness: pet.happiness,
        growth: pet.growth,
        skinId: pet.skin_id
      },
      stage,
      nextStage: nextStage || null,
      progress: Math.round(progress)
    });
  } catch (error) {
    console.error('获取宠物状态错误:', error);
    res.status(500).json({ error: '获取宠物状态失败' });
  }
});

// 喂养宠物
router.post('/feed', authenticateToken, async (req, res) => {
  try {
    const { foodType } = req.body;

    // 食物配置
    const FOODS = {
      apple: { hunger: 10, cost: 5, growth: 2, name: '苹果' },
      meat: { hunger: 25, cost: 15, growth: 5, name: '肉肉' },
      cake: { hunger: 50, cost: 30, growth: 10, name: '蛋糕' }
    };

    const food = FOODS[foodType] || FOODS.apple;
    const db = await getDatabase();

    // 检查用户积分
    const user = db.prepare('SELECT total_points FROM users WHERE id = ?').get(req.userId);
    if (user.total_points < food.cost) {
      return res.status(400).json({ error: '积分不足' });
    }

    // 获取宠物状态
    const pet = db.prepare('SELECT * FROM pets WHERE user_id = ?').get(req.userId);

    if (pet.hunger >= 100) {
      return res.status(400).json({ error: '宠物已经很饱了！' });
    }

    // 更新宠物状态
    const newHunger = Math.min(100, pet.hunger + food.hunger);
    const newGrowth = pet.growth + food.growth;

    db.prepare(`
      UPDATE pets
      SET hunger = ?, growth = ?
      WHERE user_id = ?
    `).run(newHunger, newGrowth, req.userId);

    // 扣除积分
    db.prepare(`
      UPDATE users
      SET total_points = total_points - ?
      WHERE id = ?
    `).run(food.cost, req.userId);

    // 记录积分变动
    db.prepare(`
      INSERT INTO points (user_id, amount, reason)
      VALUES (?, ?, ?)
    `).run(req.userId, -food.cost, `喂养宠物 - ${food.name}`);

    // 检查是否可以进化
    const stage = PET_STAGES[pet.stage];
    const nextStage = PET_STAGES[pet.stage + 1];

    let evolved = false;
    if (nextStage && newGrowth >= nextStage.minGrowth) {
      // 进化！
      db.prepare(`
        UPDATE pets
        SET stage = ?
        WHERE user_id = ?
      `).run(pet.stage + 1, req.userId);
      evolved = true;
    }

    res.json({
      message: `喂养成功！${pet.name}很开心！`,
      newHunger,
      newGrowth,
      cost: food.cost,
      evolved,
      nextStage: evolved ? PET_STAGES[pet.stage + 1] : null
    });
  } catch (error) {
    console.error('喂养宠物错误:', error);
    res.status(500).json({ error: '喂养失败' });
  }
});

// 和宠物玩耍
router.post('/play', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();
    const pet = db.prepare('SELECT * FROM pets WHERE user_id = ?').get(req.userId);

    if (pet.hunger < 20) {
      return res.status(400).json({ error: '宠物太饿了，不想玩...' });
    }

    // 增加心情，减少饥饿度
    const newHappiness = Math.min(100, pet.happiness + 15);
    const newHunger = Math.max(0, pet.hunger - 5);

    db.prepare(`
      UPDATE pets
      SET happiness = ?, hunger = ?
      WHERE user_id = ?
    `).run(newHappiness, newHunger, req.userId);

    // 有几率获得成长值
    const bonusGrowth = Math.random() < 0.3 ? 5 : 0;
    if (bonusGrowth > 0) {
      db.prepare(`
        UPDATE pets
        SET growth = growth + ?
        WHERE user_id = ?
      `).run(bonusGrowth, req.userId);
    }

    res.json({
      message: `${pet.name}玩得很开心！`,
      newHappiness,
      newHunger,
      bonusGrowth
    });
  } catch (error) {
    console.error('和宠物玩耍错误:', error);
    res.status(500).json({ error: '玩耍失败' });
  }
});

// 重命名宠物
router.put('/rename', authenticateToken, async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || name.length > 10) {
      return res.status(400).json({ error: '宠物名长度必须在1-10个字符之间' });
    }

    const db = await getDatabase();
    db.prepare(`
      UPDATE pets
      SET name = ?
      WHERE user_id = ?
    `).run(name, req.userId);

    res.json({ message: '重命名成功！', name });
  } catch (error) {
    console.error('重命名宠物错误:', error);
    res.status(500).json({ error: '重命名失败' });
  }
});

// 获取进化信息
router.get('/evolution', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();
    const pet = db.prepare('SELECT stage, growth FROM pets WHERE user_id = ?').get(req.userId);

    const stages = Object.entries(PET_STAGES).map(([level, info]) => ({
      level: parseInt(level),
      ...info,
      current: parseInt(level) === pet.stage,
      locked: pet.growth < info.minGrowth
    }));

    res.json({ stages, currentGrowth: pet.growth });
  } catch (error) {
    console.error('获取进化信息错误:', error);
    res.status(500).json({ error: '获取进化信息失败' });
  }
});

export default router;
