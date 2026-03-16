import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { initDatabase, seedDatabase } from './config/database.js';
import autoCollectWrongQuestion from './middleware/autoCollectWrong.js';

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// 自动收集错题中间件（全局）
app.use(autoCollectWrongQuestion);

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: '学霸小助手服务正常运行中！🐉' });
});

// API 路由
app.use('/api/v1/auth', (await import('./api/auth.js')).default);
app.use('/api/v1/user', (await import('./api/user.js')).default);
app.use('/api/v1/pet', (await import('./api/pet.js')).default);
app.use('/api/v1/gamification', (await import('./api/gamification.js')).default);
app.use('/api/v1/treasure', (await import('./api/treasure.js')).default);
app.use('/api/v1/challenge', (await import('./api/challenge.js')).default);
app.use('/api/v1/chinese', (await import('./api/chinese.js')).default);
app.use('/api/v1/math', (await import('./api/math.js')).default);
app.use('/api/v1/english', (await import('./api/english.js')).default);
app.use('/api/v1/ai', (await import('./api/ai.js')).default);
app.use('/api/v1/wrong-questions', (await import('./api/wrongQuestions.js')).default);
app.use('/api/v1/parent', (await import('./api/parent.js')).default);
app.use('/api/v1/ranking', (await import('./api/ranking.js')).default);
app.use('/api/v1/pk', (await import('./api/pk.js')).default);
app.use('/api/v1/subscription', (await import('./api/subscription.js')).default);

// 错误处理
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: {
      message: err.message || '服务器错误',
      status: err.status || 500
    }
  });
});

// 404处理
app.use((req, res) => {
  res.status(404).json({ error: '接口不存在' });
});

// 启动服务器
async function start() {
  // 初始化数据库（等待完成）
  await initDatabase();
  await seedDatabase();

  app.listen(PORT, () => {
    console.log(`
  ╔═══════════════════════════════════════╗
  ║   🎮 学霸小助手后端服务已启动！🐉    ║
  ╠═══════════════════════════════════════╣
  ║   服务地址: http://localhost:${PORT}   ║
  ║   数据库: sql.js (无需编译)            ║
  ║   错题本系统: ✅ 已启用               ║
  ║   年级适配: ✅ 已启用                  ║
  ╠═══════════════════════════════════════╣
  ║   新增功能:                            ║
  ║   - 家长端看板: ✅ 已启用              ║
  ║   - 排行榜系统: ✅ 已启用              ║
  ║   - PK对战系统: ✅ 已启用              ║
  ║   - 会员体系: ✅ 已启用                 ║
  ╚═══════════════════════════════════════╝
  `);
  });
}

start().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
