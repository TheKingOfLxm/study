import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDatabase } from '../config/database.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'xueba-helper-secret-key-2024';
const SALT_ROUNDS = 10;

// 注册
router.post('/register', async (req, res) => {
  try {
    const { username, password, nickname } = req.body;

    // 验证输入
    if (!username || !password) {
      return res.status(400).json({ error: '用户名和密码不能为空' });
    }

    if (username.length < 3) {
      return res.status(400).json({ error: '用户名至少3个字符' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: '密码至少6个字符' });
    }

    const db = await getDatabase();

    // 检查用户是否已存在
    const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existingUser) {
      return res.status(409).json({ error: '用户名已被使用' });
    }

    // 加密密码
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // 创建用户
    const result = db.prepare(`
      INSERT INTO users (username, password_hash, nickname)
      VALUES (?, ?, ?)
    `).run(username, passwordHash, nickname || username);

    const userId = result.lastInsertRowid;

    // 创建学习伙伴（宠物）
    db.prepare(`
      INSERT INTO pets (user_id, pet_type, stage, name, hunger, happiness, growth)
      VALUES (?, 'dragon', 1, '小火龙', 100, 100, 0)
    `).run(userId);

    // 赠送注册积分
    db.prepare(`
      INSERT INTO points (user_id, amount, reason)
      VALUES (?, 10, '注册奖励')
    `).run(userId);

    // 更新用户积分
    db.prepare('UPDATE users SET total_points = total_points + 10 WHERE id = ?').run(userId);

    // 赠送"初来乍到"勋章
    const firstBadge = db.prepare('SELECT id FROM badges WHERE condition_type = ?').get('register');
    if (firstBadge) {
      db.prepare(`
        INSERT INTO user_badges (user_id, badge_id)
        VALUES (?, ?)
      `).run(userId, firstBadge.id);
    }

    // 生成JWT
    const token = jwt.sign({ userId, username }, JWT_SECRET, { expiresIn: '30d' });

    // 获取用户信息
    const user = db.prepare(`
      SELECT id, username, nickname, avatar, grade, total_points, level, exp, current_title
      FROM users WHERE id = ?
    `).get(userId);

    // 获取宠物信息
    const pet = db.prepare(`
      SELECT * FROM pets WHERE user_id = ?
    `).get(userId);

    res.status(201).json({
      message: '注册成功！欢迎来到学霸小助手！🎉',
      token,
      user: {
        ...user,
        pet
      }
    });
  } catch (error) {
    console.error('注册错误:', error);
    res.status(500).json({ error: '注册失败，请稍后重试' });
  }
});

// 登录
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: '用户名和密码不能为空' });
    }

    const db = await getDatabase();

    // 查找用户
    const user = db.prepare(`
      SELECT id, username, password_hash, nickname, avatar, grade, total_points, level, exp, current_title
      FROM users WHERE username = ?
    `).get(username);

    if (!user) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    // 验证密码
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    // 生成JWT
    const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET, { expiresIn: '30d' });

    // 获取宠物信息
    const pet = db.prepare(`
      SELECT * FROM pets WHERE user_id = ?
    `).get(user.id);

    // 删除密码哈希后返回
    const { password_hash, ...userWithoutPassword } = user;

    res.json({
      message: '登录成功！欢迎回来！👋',
      token,
      user: {
        ...userWithoutPassword,
        pet
      }
    });
  } catch (error) {
    console.error('登录错误:', error);
    res.status(500).json({ error: '登录失败，请稍后重试' });
  }
});

// 获取当前用户信息
router.get('/me', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({ error: '未提供认证令牌' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    const db = await getDatabase();

    const user = db.prepare(`
      SELECT id, username, nickname, avatar, grade, total_points, level, exp, current_title
      FROM users WHERE id = ?
    `).get(decoded.userId);

    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    // 获取宠物信息
    const pet = db.prepare(`
      SELECT * FROM pets WHERE user_id = ?
    `).get(user.id);

    res.json({ user: { ...user, pet } });
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: '无效的认证令牌' });
    }
    console.error('获取用户信息错误:', error);
    res.status(500).json({ error: '获取用户信息失败' });
  }
});

// 认证中间件
export function authenticateToken(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ error: '未提供认证令牌' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    req.username = decoded.username;
    next();
  } catch (error) {
    return res.status(401).json({ error: '无效的认证令牌' });
  }
}

export default router;
