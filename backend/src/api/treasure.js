import express from 'express';
import { authenticateToken } from './auth.js';
import { getDatabase } from '../config/database.js';

const router = express.Router();

// 宝箱配置
const TREASURE_BOXES = {
  common: {
    name: '普通宝箱',
    probability: 0.5,
    color: '#8B4513',
    emoji: '📦',
    minPoints: 10,
    maxPoints: 30
  },
  rare: {
    name: '精良宝箱',
    probability: 0.3,
    color: '#4169E1',
    emoji: '🎁',
    minPoints: 50,
    maxPoints: 100
  },
  epic: {
    name: '史诗宝箱',
    probability: 0.15,
    color: '#9932CC',
    emoji: '🏆',
    minPoints: 100,
    maxPoints: 200,
    titleChance: 0.3 // 30%几率获得称号
  },
  legendary: {
    name: '传说宝箱',
    probability: 0.05,
    color: '#FFD700',
    emoji: '👑',
    minPoints: 500,
    maxPoints: 1000,
    titleChance: 0.5,
    skinChance: 0.2 // 20%几率获得皮肤
  }
};

// 开启宝箱
router.post('/open', authenticateToken, async (req, res) => {
  try {
    const { boxType } = req.body;

    // 验证宝箱类型
    if (boxType && !TREASURE_BOXES[boxType]) {
      return res.status(400).json({ error: '无效的宝箱类型' });
    }

    // 如果没有指定宝箱类型，随机生成
    let selectedType = boxType;
    if (!selectedType) {
      const roll = Math.random();
      let cumulative = 0;

      for (const [type, config] of Object.entries(TREASURE_BOXES)) {
        cumulative += config.probability;
        if (roll <= cumulative) {
          selectedType = type;
          break;
        }
      }
    }

    const box = TREASURE_BOXES[selectedType];

    // 生成奖励
    const rewards = [];

    // 积分奖励
    const points = Math.floor(Math.random() * (box.maxPoints - box.minPoints + 1)) + box.minPoints;
    rewards.push({
      type: 'points',
      value: points,
      name: `${points}积分`
    });

    const db = await getDatabase();

    // 更新用户积分
    db.prepare(`
      UPDATE users
      SET total_points = total_points + ?
      WHERE id = ?
    `).run(points, req.userId);

    db.prepare(`
      INSERT INTO points (user_id, amount, reason)
      VALUES (?, ?, ?)
    `).run(req.userId, points, `开启${box.name}`);

    // 检查特殊奖励
    // 称号
    if (box.titleChance && Math.random() < box.titleChance) {
      const titles = db.prepare('SELECT * FROM titles ORDER BY RANDOM() LIMIT 1').get();
      if (titles) {
        rewards.push({
          type: 'title',
          value: titles.name,
          name: `称号：${titles.name}`,
          color: titles.color
        });
      }
    }

    // 皮肤
    if (box.skinChance && Math.random() < box.skinChance) {
      const skins = db.prepare('SELECT * FROM pet_skins WHERE rarity != "common" ORDER BY RANDOM() LIMIT 1').get();
      if (skins) {
        // 检查是否已有皮肤
        const hasSkin = db.prepare(`
          SELECT * FROM user_items WHERE user_id = ? AND item_type = 'skin' AND item_id = ?
        `).get(req.userId, skins.id);

        if (!hasSkin) {
          db.prepare(`
            INSERT INTO user_items (user_id, item_type, item_id, quantity)
            VALUES (?, 'skin', ?, 1)
          `).run(req.userId, skins.id);

          rewards.push({
            type: 'skin',
            value: skins.name,
            name: `宠物皮肤：${skins.name}`,
            emoji: skins.emoji
          });
        }
      }
    }

    // 记录宝箱开启
    db.prepare(`
      INSERT INTO treasure_logs (user_id, box_type, reward_type, reward_value)
      VALUES (?, ?, ?, ?)
    `).run(req.userId, selectedType, JSON.stringify(rewards.map(r => r.type)), JSON.stringify(rewards));

    res.json({
      message: `开启${box.name}成功！`,
      box: {
        type: selectedType,
        name: box.name,
        emoji: box.emoji,
        color: box.color
      },
      rewards
    });
  } catch (error) {
    console.error('开启宝箱错误:', error);
    res.status(500).json({ error: '开启宝箱失败' });
  }
});

// 获取宝箱历史
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;

    const db = await getDatabase();
    const history = db.prepare(`
      SELECT * FROM treasure_logs
      WHERE user_id = ?
      ORDER BY opened_at DESC
      LIMIT ?
    `).all(req.userId, limit);

    const parsed = history.map(h => ({
      ...h,
      box: TREASURE_BOXES[h.box_type],
      rewards: JSON.parse(h.reward_value)
    }));

    res.json({ history: parsed });
  } catch (error) {
    console.error('获取宝箱历史错误:', error);
    res.status(500).json({ error: '获取宝箱历史失败' });
  }
});

// 获取掉落统计
router.get('/drops', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();
    const stats = db.prepare(`
      SELECT
        box_type,
        COUNT(*) as count
      FROM treasure_logs
      WHERE user_id = ?
      GROUP BY box_type
    `).all(req.userId);

    const total = stats.reduce((sum, s) => sum + s.count, 0);

    const parsed = stats.map(s => ({
      type: s.box_type,
      ...TREASURE_BOXES[s.box_type],
      count: s.count,
      percentage: total ? Math.round((s.count / total) * 100) : 0
    }));

    res.json({ stats: parsed, total });
  } catch (error) {
    console.error('获取掉落统计错误:', error);
    res.status(500).json({ error: '获取掉落统计失败' });
  }
});

export default router;
