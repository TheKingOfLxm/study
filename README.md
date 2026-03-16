# 学霸小助手 🎮📚

> 让学习像玩游戏一样有趣！

## 🚀 快速开始

```bash
# 一键启动（推荐）
pnpm install && pnpm dev

# 或分别启动
cd backend && pnpm install && pnpm dev  # 终端1
cd frontend && pnpm install && pnpm dev # 终端2
```

访问 http://localhost:5173 开始使用！

---

## 项目简介

一个**超有趣**的学习应用，整合语文、数学、英语三科，配合**RPG养成+虚拟宠物**系统，让孩子爱上学习！

### 🌟 核心特色

- 🦋 **学习伙伴**：一只小火龙陪你学习，通过学习喂养它，看着它进化成长！
- ⚔️ **RPG养成**：从「学习萌新」→「知识达人」→「超级学霸」，一路升级打怪！
- 🎁 **随机宝箱**：答题有几率掉落宝箱，开出积分、道具或惊喜！
- 🏰 **每周挑战**：每周特殊任务，完成后获得限定称号和奖励！
- 📖 **三科学习**：古诗成语 + 口算练习 + 单词记忆
- 🎨 **可爱UI**：明亮色彩、大图标、丰富的动画反馈

---

## 技术栈

### 前端
- **框架**: Vue 3 + Vite
- **路由**: Vue Router 4
- **状态**: Pinia
- **UI库**: Element Plus + 自定义儿童友好主题
- **动画**: Animate.css + Canvas Confetti
- **发音**: Web Speech API（免费）

### 后端
- **框架**: Express.js
- **数据库**: SQLite (better-sqlite3) - 零配置部署
- **认证**: JWT
- **安全**: Helmet + CORS + Rate Limiting

---

## 项目结构

```
learning-app/
├── frontend/           # Vue 3 前端
│   ├── src/
│   │   ├── views/
│   │   │   ├── Home.vue           # 首页（学习伙伴展示）
│   │   │   ├── Chinese/           # 语文模块
│   │   │   ├── Math/              # 数学模块
│   │   │   ├── English/           # 英语模块
│   │   │   └── Profile/           # 个人中心
│   │   ├── components/
│   │   │   ├── common/            # 公共组件
│   │   │   │   ├── Header.vue     # 顶部导航
│   │   │   │   └── LevelBar.vue   # 等级进度条
│   │   │   ├── pet/               # 学习伙伴组件
│   │   │   │   ├── PetDisplay.vue     # 宠物展示
│   │   │   │   ├── PetStatus.vue      # 状态条
│   │   │   │   └── PetEvolution.vue   # 进化动画
│   │   │   ├── gamification/      # 游戏化组件
│   │   │   │   ├── PointsDisplay.vue   # 积分显示
│   │   │   │   ├── BadgeCard.vue       # 勋章卡片
│   │   │   │   ├── CheckInButton.vue   # 打卡按钮
│   │   │   │   ├── TreasureBox.vue     # 宝箱开启动画
│   │   │   │   ├── WeeklyChallenge.vue # 每周挑战
│   │   │   │   └── LevelUpModal.vue    # 升级弹窗
│   │   │   └── study/             # 学习组件
│   │   │       ├── QuestionCard.vue    # 题目卡片
│   │   │       ├── ProgressBar.vue    # 进度条
│   │   │       └── ResultCard.vue     # 结果卡片
│   │   ├── stores/             # Pinia stores
│   │   │   ├── user.js         # 用户状态
│   │   │   ├── pet.js          # 宠物状态
│   │   │   └── game.js         # 游戏状态
│   │   ├── router/             # 路由
│   │   ├── api/                # API 封装
│   │   ├── utils/              # 工具函数
│   │   │   ├── speech.js       # 发音工具
│   │   │   ├── confetti.js     # 庆祝特效
│   │   │   └── treasure.js     # 宝箱随机算法
│   │   └── assets/             # 静态资源
│   │       ├── pets/           # 宠物图片
│   │       ├── badges/         # 勋章图标
│   │       └── sounds/         # 音效
│   └── vite.config.js
├── backend/            # Express 后端
│   ├── src/
│   │   ├── api/             # 路由
│   │   │   ├── auth.js
│   │   │   ├── chinese.js
│   │   │   ├── math.js
│   │   │   ├── english.js
│   │   │   ├── user.js
│   │   │   ├── pet.js          # 宠物相关API
│   │   │   └── gamification.js
│   │   ├── controllers/     # 控制器
│   │   ├── services/        # 业务逻辑
│   │   │   ├── pet.service.js      # 宠物逻辑
│   │   │   ├── level.service.js    # 等级逻辑
│   │   │   ├── treasure.service.js # 宝箱逻辑
│   │   │   └── challenge.service.js # 挑战逻辑
│   │   ├── models/          # 数据模型
│   │   ├── middleware/      # 中间件
│   │   └── config/          # 配置
│   │       └── database.js  # 数据库配置
│   └── data/
│       └── learning.db      # SQLite 数据库
└── README.md
```

---

## 功能模块

### 🦋 学习伙伴系统

**虚拟宠物 - 小火龙**
| 阶段 | 名称 | 升级条件 | 特殊效果 |
|------|------|----------|----------|
| 1级 | 龙蛋宝宝 | 注册获得 | 欢迎新伙伴 |
| 5级 | 火焰幼龙 | 累计学习100分钟 | 解锁新表情 |
| 10级 | 烈焰成长龙 | 获得首个勋章 | 解锁新皮肤 |
| 20级 | 炎龙骑士 | 等级达到20 | 专属称号 |
| 30级 | 远古炎龙皇 | 连续学习30天 | 传说级外观 |

**宠物状态**
- 🔥 饱食度：学习获得，时间流逝消耗
- ❤️ 心情值：打卡和满分增加
- ⭐ 成长值：完成学习任务获得

### ⚔️ RPG等级系统

**等级称号**
| 等级 | 称号 | 升级所需经验 |
|------|------|--------------|
| 1 | 学习萌新 | 0 |
| 5 | 知识学徒 | 100经验 |
| 10 | 学海小将 | 500经验 |
| 15 | 智慧勇士 | 1500经验 |
| 20 | 学霸大师 | 3000经验 |
| 25 | 超级学霸 | 6000经验 |
| 30 | 知识传说 | 10000经验 |

**经验获取**
- 答对一题：+1 经验
- 完成一次学习：+5 经验
- 满分通关：+20 经验
- 获得勋章：+50 经验

### 🎁 随机宝箱系统

每次答题后有 **30%几率** 掉落宝箱：
- 📦 **普通宝箱** (50%): 10-30积分
- 🎁 **精良宝箱** (30%): 50积分 + 随机道具
- 🏆 **史诗宝箱** (15%): 100积分 + 稀有称号
- 👑 **传说宝箱** (5%): 500积分 + 限定外观

**特殊道具**
- 🍀 双倍经验卡（30分钟）
- ⏰ 时间冻结卡（暂停饱食度消耗）
- 🎯 满分祝福（下次答题必对一题）
- 🎨 彩色皮肤碎片

### 🏰 每周挑战

**周一-周五 每日任务**
- 完成20道口算题 → 50积分
- 学习5个新单词 → 50积分
- 背诵2首古诗 → 50积分

**周末特别挑战**
- 连续答对30题 → 「坚毅战士」称号 + 200积分
- 一次性学习50个单词 → 「词汇大师」称号 + 300积分

**每月终极挑战**
- 本月学习满1000分钟 → 「月度学霸」徽章 + 1000积分

### 📖 三科学习模块

**语文模块**
- 古诗列表和详情展示
- 古诗背诵测试（填空、默写）
- 成语卡片翻转学习
- 成语接龙游戏

**数学模块**
- 口算练习（自动出题，难度递增）
- 应用题闯关模式
- 答题速度挑战
- 错题本功能

**英语模块**
- 单词卡片展示（翻转记忆）
- 单词发音（Web Speech API）
- 单词拼写测试
- 单词连连看游戏

---

## 积分勋章系统

### 积分获取方式
| 行为 | 积分 |
|------|------|
| 完成注册 | +10 |
| 每日打卡 | +10 |
| 连续打卡3天 | +50 |
| 连续打卡7天 | +100 |
| 背诵一首古诗 | +5 |
| 完成10道口算题 | +10 |
| 学习一个单词 | +2 |
| 单次测试满分 | +50 |

### 勋章列表
| 勋章 | 条件 | 奖励 |
|------|------|------|
| 🌟 初来乍到 | 完成注册 | 10分 |
| 🔥 连续打卡3天 | consecutive_days >= 3 | 50分 |
| 🔥 连续打卡7天 | consecutive_days >= 7 | 100分 |
| 🏅 打卡一个月 | consecutive_days >= 30 | 500分 |
| 📜 古诗小达人 | 背诵10首古诗 | 100分 |
| 🧮 口算小能手 | 完成100道口算题 | 100分 |
| 📖 单词收集家 | 学习50个单词 | 100分 |
| 👑 满分王者 | 单次测试满分 | 50分 |

---

## API 接口

### 认证
```
POST   /api/v1/auth/register       # 注册（赠送龙蛋）
POST   /api/v1/auth/login          # 登录
GET    /api/v1/auth/me             # 获取当前用户
```

### 学习伙伴（宠物）
```
GET    /api/v1/pet/status          # 获取宠物状态
POST   /api/v1/pet/feed            # 喂养宠物（消耗积分）
GET    /api/v1/pet/evolution       # 获取进化信息
POST   /api/v1/pet/play            # 和宠物玩耍
```

### 等级系统
```
GET    /api/v1/user/level          # 获取等级信息
GET    /api/v1/user/exp            # 获取经验值
POST   /api/v1/user/level-up       # 升级操作
GET    /api/v1/user/titles         # 获取称号列表
PUT    /api/v1/user/equip-title    # 装备称号
```

### 宝箱奖励
```
POST   /api/v1/treasure/open       # 开启宝箱
GET    /api/v1/treasure/history    # 宝箱历史
GET    /api/v1/treasure/drops      # 掉落记录
```

### 每周挑战
```
GET    /api/v1/challenge/weekly    # 获取本周挑战
POST   /api/v1/challenge/complete  # 完成挑战
GET    /api/v1/challenge/rewards   # 挑战奖励
```

### 三科学习
```
# 语文
GET    /api/v1/chinese/poems           # 获取古诗列表
GET    /api/v1/chinese/poems/:id       # 获取古诗详情
POST   /api/v1/chinese/poems/:id/quiz  # 提交古诗测试
GET    /api/v1/chinese/idioms          # 获取成语列表
POST   /api/v1/chinese/idioms/quiz     # 提交成语测试

# 数学
GET    /api/v1/math/calculation        # 获取口算题
POST   /api/v1/math/calculation/submit # 提交答案（可能掉落宝箱）
GET    /api/v1/math/word-problems      # 获取应用题
POST   /api/v1/math/word-problems/:id/submit

# 英语
GET    /api/v1/english/words           # 获取单词列表
GET    /api/v1/english/words/:id       # 获取单词详情
GET    /api/v1/english/audio/:word     # 获取发音
POST   /api/v1/english/quiz            # 提交单词测试
```

### 用户系统
```
GET    /api/v1/user/profile            # 用户资料
GET    /api/v1/user/stats              # 学习统计
POST   /api/v1/user/check-in           # 每日打卡
PUT    /api/v1/user/profile            # 更新资料
GET    /api/v1/user/inventory          # 道具背包
POST   /api/v1/user/use-item           # 使用道具
```

### 游戏化
```
GET    /api/v1/gamification/points     # 积分记录
GET    /api/v1/gamification/badges     # 勋章列表
GET    /api/v1/gamification/my-badges  # 我的勋章
GET    /api/v1/gamification/rankings   # 排行榜
```

---

## 开发步骤

### 第一阶段：项目搭建
- [ ] 初始化项目目录结构
- [ ] 配置 Vite + Vue 3 前端项目
- [ ] 配置 Express 后端项目
- [ ] 设置 SQLite 数据库和表结构
- [ ] 配置前后端联调

### 第二阶段：用户与宠物系统
- [ ] 实现用户注册/登录
- [ ] JWT 认证中间件
- [ ] **学习伙伴系统**
  - [ ] 宠物状态数据结构
  - [ ] 宠物展示组件
  - [ ] 宠物进化逻辑
- [ ] 个人中心页面

### 第三阶段：RPG等级系统
- [ ] 等级与经验值计算
- [ ] 称号系统
- [ ] 升级动画与弹窗
- [ ] 等级进度条组件

### 第四阶段：宝箱与挑战
- [ ] 随机宝箱算法
- [ ] 宝箱开启动画
- [ ] 每周挑战系统
- [ ] 道具背包功能

### 第五阶段：三科学习模块
- [ ] **语文模块**：古诗列表、背诵测试、成语卡片
- [ ] **数学模块**：口算练习、应用题、速度挑战
- [ ] **英语模块**：单词卡片、发音、拼写测试

### 第六阶段：游戏化完善
- [ ] 积分显示与累计
- [ ] 勋章展示墙
- [ ] 每日打卡功能
- [ ] 排行榜功能
- [ ] 自动勋章检测

### 第七阶段：UI与动画
- [ ] 学习数据统计页面
- [ ] ECharts 图表展示
- [ ] 宠物动画效果
- [ ] 宝箱开启特效
- [ ] 升级庆祝动画
- [ ] 音效系统
- [ ] 响应式适配

---

## 初始数据准备

需要准备的基础数据：
- **古诗**: 50首小学必背古诗
- **成语**: 100个常用成语
- **口算**: 自动生成算法
- **应用题**: 50道四年级应用题
- **单词**: 200个小学英语单词（按分类）

---

## 部署

### 开发环境
```bash
# 安装依赖
pnpm install

# 启动前端
cd frontend && pnpm dev    # http://localhost:5173

# 启动后端
cd backend && pnpm dev     # http://localhost:3000
```

### 生产部署
```bash
# 构建前端
cd frontend && pnpm build

# 启动服务（后端同时服务前端静态文件）
cd backend && node server.js
```

---

## 验证测试清单

部署完成后测试：

### 基础功能
- [ ] 注册新用户（获得龙蛋宠物）
- [ ] 登录系统
- [ ] 查看学习伙伴状态
- [ ] 查看等级和经验值

### 学习功能
- [ ] 学习一首古诗并测试
- [ ] 完成10道口算题（检查宝箱掉落）
- [ ] 学习5个英语单词（测试发音）
- [ ] 完成成语填空测试

### 游戏化功能
- [ ] 完成每日打卡
- [ ] 喂养宠物
- [ ] 开启宝箱获得奖励
- [ ] 查看本周挑战
- [ ] 查看积分和勋章
- [ ] 查看排行榜
- [ ] 查看学习统计
- [ ] 升级动画展示
- [ ] 宠物进化动画

---

## 许可证

MIT
