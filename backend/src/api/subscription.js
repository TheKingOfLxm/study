import express from 'express';
import { authenticateToken } from './auth.js';
import { getDatabase } from '../config/database.js';

const router = express.Router();

// 获取会员权益列表（公开接口，无需登录）
router.get('/benefits', async (req, res) => {
  try {
    res.json({
      plans: {
        monthly: {
          name: BENEFITS.monthly.name,
          price: BENEFITS.monthly.price,
          duration: BENEFITS.monthly.duration,
          benefits: BENEFITS.monthly.benefits.map(b => ({
            type: b.type,
            name: b.name,
            limit: b.limit,
            period: b.period
          }))
        },
        quarterly: {
          name: BENEFITS.quarterly.name,
          price: BENEFITS.quarterly.price,
          duration: BENEFITS.quarterly.duration,
          benefits: BENEFITS.quarterly.benefits.map(b => ({
            type: b.type,
            name: b.name,
            limit: b.limit,
            period: b.period
          }))
        },
        yearly: {
          name: BENEFITS.yearly.name,
          price: BENEFITS.yearly.price,
          duration: BENEFITS.yearly.duration,
          benefits: BENEFITS.yearly.benefits.map(b => ({
            type: b.type,
            name: b.name,
            limit: b.limit,
            period: b.period
          }))
        }
      }
    });
  } catch (error) {
    console.error('获取会员权益错误:', error);
    res.status(500).json({ error: '获取会员权益失败' });
  }
});

// 会员权益配置
const BENEFITS = {
  monthly: {
    name: '月度会员',
    price: 29.9,
    duration: 30,
    benefits: [
      { type: 'ai_questions', name: 'AI题目生成', limit: 100, period: 'monthly' },
      { type: 'ai_analysis', name: 'AI学习分析', limit: 50, period: 'monthly' },
      { type: 'pk_unlimited', name: '无限次PK', limit: -1, period: 'daily' },
      { type: 'pet_skin', name: '专属宠物皮肤', limit: 3, period: 'monthly' },
      { type: 'no_ads', name: '无广告体验', limit: -1, period: 'daily' }
    ]
  },
  quarterly: {
    name: '季度会员',
    price: 79.9,
    duration: 90,
    benefits: [
      { type: 'ai_questions', name: 'AI题目生成', limit: 400, period: 'monthly' },
      { type: 'ai_analysis', name: 'AI学习分析', limit: 200, period: 'monthly' },
      { type: 'pk_unlimited', name: '无限次PK', limit: -1, period: 'daily' },
      { type: 'pet_skin', name: '专属宠物皮肤', limit: 10, period: 'monthly' },
      { type: 'no_ads', name: '无广告体验', limit: -1, period: 'daily' },
      { type: 'exclusive_badge', name: '专属徽章', limit: 1, period: 'quarterly' }
    ]
  },
  yearly: {
    name: '年度会员',
    price: 299.9,
    duration: 365,
    benefits: [
      { type: 'ai_questions', name: 'AI题目生成', limit: -1, period: 'daily' },
      { type: 'ai_analysis', name: 'AI学习分析', limit: -1, period: 'daily' },
      { type: 'pk_unlimited', name: '无限次PK', limit: -1, period: 'daily' },
      { type: 'pet_skin', name: '专属宠物皮肤', limit: -1, period: 'daily' },
      { type: 'no_ads', name: '无广告体验', limit: -1, period: 'daily' },
      { type: 'exclusive_badge', name: '专属徽章', limit: 4, period: 'yearly' },
      { type: 'priority_support', name: '优先客服', limit: -1, period: 'daily' },
      { type: 'early_access', name: '功能抢先体验', limit: -1, period: 'daily' }
    ]
  }
};

// 获取会员状态
router.get('/status', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();

    const subscription = db.prepare(`
      SELECT * FROM subscriptions
      WHERE user_id = ? AND status = 'active'
        AND (end_date IS NULL OR end_date >= DATE('now'))
      ORDER BY created_at DESC
      LIMIT 1
    `).get(req.userId);

    if (!subscription) {
      return res.json({
        isSubscribed: false,
        plan: null,
        benefits: []
      });
    }

    // 获取权益使用情况
    const benefits = db.prepare(`
      SELECT * FROM subscription_benefits
      WHERE user_id = ?
    `).all(req.userId);

    // 格式化权益
    const formattedBenefits = benefits.map(b => ({
      type: b.benefit_type,
      name: b.benefit_name,
      used: b.used_count,
      limit: b.limit_count,
      remaining: b.limit_count === -1 ? -1 : Math.max(0, b.limit_count - b.used_count),
      period: b.period,
      lastUsedAt: b.last_used_at
    }));

    // 计算剩余天数
    let remainingDays = 0;
    if (subscription.end_date) {
      const endDate = new Date(subscription.end_date);
      const today = new Date();
      remainingDays = Math.max(0, Math.ceil((endDate - today) / (1000 * 60 * 60 * 24)));
    }

    res.json({
      isSubscribed: true,
      subscription: {
        id: subscription.id,
        planType: subscription.plan_type,
        status: subscription.status,
        startDate: subscription.start_date,
        endDate: subscription.end_date,
        remainingDays,
        autoRenew: subscription.auto_renew === 1,
        amount: subscription.amount
      },
      benefits: formattedBenefits
    });
  } catch (error) {
    console.error('获取会员状态错误:', error);
    res.status(500).json({ error: '获取会员状态失败' });
  }
});

// 获取会员权益列表
router.get('/benefits', authenticateToken, async (req, res) => {
  try {
    const { plan } = req.query;

    if (plan && !BENEFITS[plan]) {
      return res.status(400).json({ error: '无效的会员类型' });
    }

    const plans = plan ? { [plan]: BENEFITS[plan] } : BENEFITS;

    res.json({
      plans: Object.entries(plans).map(([key, value]) => ({
        type: key,
        name: value.name,
        price: value.price,
        duration: value.duration,
        benefits: value.benefits
      }))
    });
  } catch (error) {
    console.error('获取会员权益错误:', error);
    res.status(500).json({ error: '获取会员权益失败' });
  }
});

// 购买会员
router.post('/purchase', authenticateToken, async (req, res) => {
  try {
    const { planType, paymentMethod } = req.body;

    if (!planType) {
      return res.status(400).json({ error: '请选择会员类型' });
    }

    if (!BENEFITS[planType]) {
      return res.status(400).json({ error: '无效的会员类型' });
    }

    const db = await getDatabase();

    // 检查是否已有激活的订阅
    const existing = db.prepare(`
      SELECT * FROM subscriptions
      WHERE user_id = ? AND status = 'active'
        AND (end_date IS NULL OR end_date >= DATE('now'))
    `).get(req.userId);

    const plan = BENEFITS[planType];
    const startDate = new Date().toISOString().split('T')[0];
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + plan.duration);
    const endDateStr = endDate.toISOString().split('T')[0];

    if (existing) {
      // 升级或续费
      const existingPlan = BENEFITS[existing.plan_type];
      const existingEndDate = existing.end_date ? new Date(existing.end_date) : new Date();

      // 如果是同一类型，续费
      if (existing.plan_type === planType) {
        const newEndDate = new Date(existingEndDate);
        newEndDate.setDate(newEndDate.getDate() + plan.duration);

        db.prepare(`
          UPDATE subscriptions
          SET end_date = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(newEndDate.toISOString().split('T')[0], existing.id);
      } else {
        // 升级（取消旧订阅，创建新订阅）
        db.prepare(`
          UPDATE subscriptions
          SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(existing.id);

        // 创建新订阅
        db.prepare(`
          INSERT INTO subscriptions (user_id, plan_type, status, start_date, end_date, amount, currency)
          VALUES (?, ?, 'active', ?, ?, ?, ?)
        `).run(req.userId, planType, startDate, endDateStr, plan.price, 'CNY');
      }
    } else {
      // 新订阅
      db.prepare(`
        INSERT INTO subscriptions (user_id, plan_type, status, start_date, end_date, amount, currency)
        VALUES (?, ?, 'active', ?, ?, ?, ?)
      `).run(req.userId, planType, startDate, endDateStr, plan.price, 'CNY');
    }

    // 初始化权益使用记录
    for (const benefit of plan.benefits) {
      const existingBenefit = db.prepare(`
        SELECT * FROM subscription_benefits
        WHERE user_id = ? AND benefit_type = ? AND period = ?
      `).get(req.userId, benefit.type, benefit.period);

      if (!existingBenefit) {
        db.prepare(`
          INSERT INTO subscription_benefits (user_id, benefit_type, benefit_name, limit_count, period)
          VALUES (?, ?, ?, ?, ?)
        `).run(req.userId, benefit.type, benefit.name, benefit.limit, benefit.period);
      }
    }

    // 奖励积分
    const bonusPoints = planType === 'yearly' ? 500 : planType === 'quarterly' ? 200 : 50;
    db.prepare(`
      INSERT INTO points (user_id, amount, reason)
      VALUES (?, ?, ?)
    `).run(req.userId, bonusPoints, `购买${plan.name}`);

    db.prepare(`
      UPDATE users
      SET total_points = total_points + ?
      WHERE id = ?
    `).run(bonusPoints, req.userId);

    res.json({
      message: `成功购买${plan.name}！`,
      subscription: {
        planType,
        status: 'active',
        startDate,
        endDate: endDateStr,
        benefits: plan.benefits
      },
      bonusPoints
    });
  } catch (error) {
    console.error('购买会员错误:', error);
    res.status(500).json({ error: '购买会员失败' });
  }
});

// 取消订阅
router.post('/cancel', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();

    const subscription = db.prepare(`
      SELECT * FROM subscriptions
      WHERE user_id = ? AND status = 'active'
      ORDER BY created_at DESC
      LIMIT 1
    `).get(req.userId);

    if (!subscription) {
      return res.status(404).json({ error: '没有找到激活的订阅' });
    }

    db.prepare(`
      UPDATE subscriptions
      SET status = 'cancelled',
          auto_renew = 0,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(subscription.id);

    res.json({
      message: '已取消订阅',
      endDate: subscription.end_date,
      note: subscription.end_date
        ? `您可以继续享受会员权益至 ${subscription.end_date}`
        : '订阅已立即取消'
    });
  } catch (error) {
    console.error('取消订阅错误:', error);
    res.status(500).json({ error: '取消订阅失败' });
  }
});

// 检查权益使用
router.post('/check', authenticateToken, async (req, res) => {
  try {
    const { benefitType } = req.body;

    if (!benefitType) {
      return res.status(400).json({ error: '请指定权益类型' });
    }

    const db = await getDatabase();

    // 检查是否有激活的订阅
    const subscription = db.prepare(`
      SELECT * FROM subscriptions
      WHERE user_id = ? AND status = 'active'
        AND (end_date IS NULL OR end_date >= DATE('now'))
    `).get(req.userId);

    if (!subscription) {
      return res.json({
        hasAccess: false,
        reason: '没有激活的会员订阅'
      });
    }

    // 获取权益配置
    const plan = BENEFITS[subscription.plan_type];
    const benefitConfig = plan.benefits.find(b => b.type === benefitType);

    if (!benefitConfig) {
      return res.json({
        hasAccess: false,
        reason: '当前会员套餐不包含此权益'
      });
    }

    // 获取使用记录
    const benefit = db.prepare(`
      SELECT * FROM subscription_benefits
      WHERE user_id = ? AND benefit_type = ? AND period = ?
    `).get(req.userId, benefitType, benefitConfig.period);

    if (!benefit) {
      return res.json({
        hasAccess: true,
        unlimited: benefitConfig.limit === -1,
        remaining: benefitConfig.limit === -1 ? -1 : benefitConfig.limit
      });
    }

    // 检查周期是否需要重置
    const lastUsed = benefit.last_used_at ? new Date(benefit.last_used_at) : new Date(0);
    const now = new Date();
    let shouldReset = false;

    if (benefitConfig.period === 'daily') {
      shouldReset = lastUsed.toDateString() !== now.toDateString();
    } else if (benefitConfig.period === 'monthly') {
      shouldReset = lastUsed.getMonth() !== now.getMonth() || lastUsed.getFullYear() !== now.getFullYear();
    } else if (benefitConfig.period === 'quarterly') {
      const currentQuarter = Math.floor(now.getMonth() / 3);
      const lastQuarter = Math.floor(lastUsed.getMonth() / 3);
      shouldReset = currentQuarter !== lastQuarter || lastUsed.getFullYear() !== now.getFullYear();
    } else if (benefitConfig.period === 'yearly') {
      shouldReset = lastUsed.getFullYear() !== now.getFullYear();
    }

    if (shouldReset) {
      db.prepare(`
        UPDATE subscription_benefits
        SET used_count = 0
        WHERE id = ?
      `).run(benefit.id);
      benefit.used_count = 0;
    }

    const unlimited = benefit.limit_count === -1;
    const remaining = unlimited ? -1 : Math.max(0, benefit.limit_count - benefit.used_count);
    const hasAccess = unlimited || remaining > 0;

    res.json({
      hasAccess,
      unlimited,
      used: benefit.used_count,
      limit: benefit.limit_count,
      remaining,
      period: benefitConfig.period
    });
  } catch (error) {
    console.error('检查权益错误:', error);
    res.status(500).json({ error: '检查权益失败' });
  }
});

// 使用权益（计数）
router.post('/use', authenticateToken, async (req, res) => {
  try {
    const { benefitType } = req.body;

    if (!benefitType) {
      return res.status(400).json({ error: '请指定权益类型' });
    }

    const db = await getDatabase();

    // 先检查是否可以使用
    const checkResponse = await checkBenefitAccess(req.userId, benefitType, db);

    if (!checkResponse.hasAccess) {
      return res.status(403).json({
        error: '权益不可用',
        reason: checkResponse.reason
      });
    }

    if (!checkResponse.unlimited && checkResponse.remaining <= 0) {
      return res.status(403).json({
        error: '权益使用次数已用完',
        remaining: 0
      });
    }

    // 更新使用次数
    db.prepare(`
      UPDATE subscription_benefits
      SET used_count = used_count + 1,
          last_used_at = CURRENT_TIMESTAMP
      WHERE user_id = ? AND benefit_type = ?
    `).run(req.userId, benefitType);

    res.json({
      message: '权益使用成功',
      benefitType,
      remaining: checkResponse.unlimited ? -1 : checkResponse.remaining - 1
    });
  } catch (error) {
    console.error('使用权益错误:', error);
    res.status(500).json({ error: '使用权益失败' });
  }
});

// 辅助函数：检查权益访问权限
async function checkBenefitAccess(userId, benefitType, db) {
  const subscription = db.prepare(`
    SELECT * FROM subscriptions
    WHERE user_id = ? AND status = 'active'
      AND (end_date IS NULL OR end_date >= DATE('now'))
  `).get(userId);

  if (!subscription) {
    return { hasAccess: false, reason: '没有激活的会员订阅' };
  }

  const plan = BENEFITS[subscription.plan_type];
  const benefitConfig = plan.benefits.find(b => b.type === benefitType);

  if (!benefitConfig) {
    return { hasAccess: false, reason: '当前会员套餐不包含此权益' };
  }

  const benefit = db.prepare(`
    SELECT * FROM subscription_benefits
    WHERE user_id = ? AND benefit_type = ? AND period = ?
  `).get(userId, benefitType, benefitConfig.period);

  if (!benefit) {
    return {
      hasAccess: true,
      unlimited: benefitConfig.limit === -1,
      remaining: benefitConfig.limit === -1 ? -1 : benefitConfig.limit
    };
  }

  const unlimited = benefit.limit_count === -1;
  const remaining = unlimited ? -1 : Math.max(0, benefit.limit_count - benefit.used_count);

  return {
    hasAccess: unlimited || remaining > 0,
    unlimited,
    remaining
  };
}

// 获取购买记录
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const db = await getDatabase();

    const history = db.prepare(`
      SELECT
        s.*,
        u.username
      FROM subscriptions s
      INNER JOIN users u ON s.user_id = u.id
      WHERE s.user_id = ?
      ORDER BY s.created_at DESC
      LIMIT ?
    `).all(req.userId, parseInt(limit));

    res.json({
      history: history.map(record => ({
        id: record.id,
        planType: record.plan_type,
        status: record.status,
        startDate: record.start_date,
        endDate: record.end_date,
        amount: record.amount,
        currency: record.currency,
        createdAt: record.created_at
      }))
    });
  } catch (error) {
    console.error('获取购买记录错误:', error);
    res.status(500).json({ error: '获取购买记录失败' });
  }
});

// 恢复订阅
router.post('/restore', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();

    // 查找已取消但未过期的订阅
    const subscription = db.prepare(`
      SELECT * FROM subscriptions
      WHERE user_id = ? AND status = 'cancelled'
        AND end_date >= DATE('now')
      ORDER BY created_at DESC
      LIMIT 1
    `).get(req.userId);

    if (!subscription) {
      return res.status(404).json({ error: '没有找到可恢复的订阅' });
    }

    // 恢复订阅
    db.prepare(`
      UPDATE subscriptions
      SET status = 'active', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(subscription.id);

    res.json({
      message: '订阅已恢复',
      subscription: {
        planType: subscription.plan_type,
        status: 'active',
        endDate: subscription.end_date
      }
    });
  } catch (error) {
    console.error('恢复订阅错误:', error);
    res.status(500).json({ error: '恢复订阅失败' });
  }
});

export default router;
