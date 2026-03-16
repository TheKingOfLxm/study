<template>
  <div class="pk-battle-lobby">
    <!-- 顶部标题 -->
    <header class="lobby-header">
      <div class="header-content">
        <div class="title-section">
          <div class="battle-icon">⚔️</div>
          <h1>PK 对战大厅</h1>
        </div>
        <div class="user-stats">
          <div class="stat-item">
            <span class="icon">🏆</span>
            <span class="value">{{ userStats.wins }}</span>
            <span class="label">胜场</span>
          </div>
          <div class="stat-item">
            <span class="icon">⚡</span>
            <span class="value">{{ userStats.winRate }}%</span>
            <span class="label">胜率</span>
          </div>
          <div class="stat-item">
            <span class="icon">🔥</span>
            <span class="value">{{ userStats.streak }}</span>
            <span class="label">连胜</span>
          </div>
        </div>
      </div>
    </header>

    <main class="lobby-content">
      <!-- 选择对战模式 -->
      <section class="mode-section">
        <h2 class="section-title">
          <el-icon><Trophy /></el-icon>
          选择对战模式
        </h2>
        <div class="mode-grid">
          <div
            class="mode-card"
            :class="{ active: selectedMode === 'speed' }"
            @click="selectMode('speed')"
          >
            <div class="mode-icon">⚡</div>
            <div class="mode-name">速度赛</div>
            <div class="mode-desc">看谁答得更快</div>
            <div class="mode-reward">奖励: 50积分</div>
            <div class="mode-duration">⏱️ 3分钟</div>
          </div>

          <div
            class="mode-card"
            :class="{ active: selectedMode === 'accuracy' }"
            @click="selectMode('accuracy')"
          >
            <div class="mode-icon">🎯</div>
            <div class="mode-name">准确率赛</div>
            <div class="mode-desc">比拼正确率</div>
            <div class="mode-reward">奖励: 40积分</div>
            <div class="mode-duration">⏱️ 5分钟</div>
          </div>

          <div
            class="mode-card"
            :class="{ active: selectedMode === 'challenge' }"
            @click="selectMode('challenge')"
          >
            <div class="mode-icon">⚔️</div>
            <div class="mode-name">答题对战</div>
            <div class="mode-desc">经典PK模式</div>
            <div class="mode-reward">奖励: 60积分</div>
            <div class="mode-duration">⏱️ 8分钟</div>
          </div>
        </div>
      </section>

      <!-- 选择对手 -->
      <section class="opponent-section">
        <h2 class="section-title">
          <el-icon><User /></el-icon>
          选择对手
        </h2>
        <div class="opponent-grid">
          <div
            class="opponent-card"
            :class="{ active: selectedOpponent === 'random' }"
            @click="selectOpponent('random')"
          >
            <div class="opponent-icon">🎲</div>
            <div class="opponent-name">随机匹配</div>
            <div class="opponent-info">系统自动匹配</div>
            <div class="online-count">
              <span class="dot"></span>
              {{ onlineCount }}人在线
            </div>
          </div>

          <div
            class="opponent-card"
            :class="{ active: selectedOpponent === 'friend' }"
            @click="selectOpponent('friend')"
          >
            <div class="opponent-icon">👥</div>
            <div class="opponent-name">好友排行</div>
            <div class="opponent-info">挑战好友</div>
            <div class="friend-count">{{ friendsCount }}位好友</div>
          </div>

          <div
            class="opponent-card"
            :class="{ active: selectedOpponent === 'class' }"
            @click="selectOpponent('class')"
          >
            <div class="opponent-icon">🏫</div>
            <div class="opponent-name">班级排行</div>
            <div class="opponent-info">班级PK</div>
            <div class="class-count">{{ classmatesCount }}位同学</div>
          </div>
        </div>
      </section>

      <!-- 选择学科 -->
      <section class="subject-section">
        <h2 class="section-title">
          <el-icon><Reading /></el-icon>
          选择学科
        </h2>
        <div class="subject-selector">
          <el-radio-group v-model="selectedSubject" size="large">
            <el-radio-button value="math">
              <span class="subject-icon">🧮</span>
              数学
            </el-radio-button>
            <el-radio-button value="chinese">
              <span class="subject-icon">📜</span>
              语文
            </el-radio-button>
            <el-radio-button value="english">
              <span class="subject-icon">🔤</span>
              英语
            </el-radio-button>
            <el-radio-button value="mixed">
              <span class="subject-icon">🎯</span>
              综合科目
            </el-radio-button>
          </el-radio-group>
        </div>
      </section>

      <!-- 操作按钮 -->
      <div class="action-buttons">
        <el-button
          type="primary"
          size="large"
          class="start-btn"
          @click="startMatching"
          :loading="matching"
          :disabled="!selectedMode || !selectedOpponent"
        >
          <template v-if="!matching">
            <span class="btn-icon">⚔️</span>
            开始匹配
          </template>
          <template v-else>
            正在匹配对手...
          </template>
        </el-button>
        <el-button size="large" @click="showMyRecord">
          <span class="btn-icon">📊</span>
          查看我的战绩
        </el-button>
      </div>

      <!-- 最近战绩 -->
      <section class="recent-battles">
        <h2 class="section-title">
          <el-icon><Clock /></el-icon>
          最近战绩
        </h2>
        <div class="battles-list">
          <div
            class="battle-item"
            v-for="battle in recentBattles"
            :key="battle.id"
            @click="viewBattleDetail(battle)"
          >
            <div class="battle-result" :class="battle.result">
              {{ battle.result === 'win' ? '胜利' : battle.result === 'lose' ? '失败' : '平局' }}
            </div>
            <div class="battle-info">
              <div class="battle-opponent">vs {{ battle.opponent }}</div>
              <div class="battle-score">{{ battle.myScore }} : {{ battle.opponentScore }}</div>
            </div>
            <div class="battle-time">{{ battle.time }}</div>
            <div class="battle-reward" v-if="battle.result === 'win'">
              +{{ battle.reward }}积分
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- 匹配成功弹窗 -->
    <el-dialog
      v-model="showMatchDialog"
      title="匹配成功！"
      width="500px"
      :show-close="false"
      :close-on-click-modal="false"
    >
      <div class="match-content">
        <div class="match-players">
          <div class="player left">
            <el-avatar :size="80" :src="currentUser.avatar">
              {{ currentUser.nickname?.charAt(0) }}
            </el-avatar>
            <div class="player-name">{{ currentUser.nickname }}</div>
            <div class="player-level">Lv.{{ currentUser.level }}</div>
          </div>
          <div class="vs-text">VS</div>
          <div class="player right">
            <el-avatar :size="80" :src="matchedOpponent.avatar">
              {{ matchedOpponent.nickname?.charAt(0) }}
            </el-avatar>
            <div class="player-name">{{ matchedOpponent.nickname }}</div>
            <div class="player-level">Lv.{{ matchedOpponent.level }}</div>
          </div>
        </div>
        <div class="countdown">{{ countdown }}秒后开始</div>
      </div>
      <template #footer>
        <el-button @click="cancelMatch">取消</el-button>
        <el-button type="primary" @click="enterBattle">立即开始</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Trophy, User, Reading, Clock } from '@element-plus/icons-vue'
import request from '../../api/request'

const router = useRouter()

// 响应式数据
const selectedMode = ref('speed')
const selectedOpponent = ref('random')
const selectedSubject = ref('math')
const matching = ref(false)
const showMatchDialog = ref(false)
const countdown = ref(5)
const onlineCount = ref(156)
const friendsCount = ref(8)
const classmatesCount = ref(25)

const userStats = ref({
  wins: 0,
  winRate: 0,
  streak: 0
})

const currentUser = ref({
  nickname: '',
  level: 1,
  avatar: ''
})

const matchedOpponent = ref({
  nickname: '',
  level: 0,
  avatar: ''
})

const recentBattles = ref([])

let countdownTimer = null

// 选择模式
const selectMode = (mode) => {
  selectedMode.value = mode
}

// 选择对手
const selectOpponent = (opponent) => {
  selectedOpponent.value = opponent
}

// 开始匹配
const startMatching = async () => {
  matching.value = true
  try {
    const res = await request.post('/pk/match', {
      mode: selectedMode.value,
      opponent: selectedOpponent.value,
      subject: selectedSubject.value
    })

    matchedOpponent.value = res.opponent || { nickname: 'AI对手', level: 1, avatar: '' }
    showMatchDialog.value = true
    startCountdown()
  } catch (error) {
    ElMessage.error('匹配失败，请重试')
  } finally {
    matching.value = false
  }
}

// 倒计时
const startCountdown = () => {
  countdown.value = 5
  countdownTimer = setInterval(() => {
    countdown.value--
    if (countdown.value <= 0) {
      clearInterval(countdownTimer)
      enterBattle()
    }
  }, 1000)
}

// 取消匹配
const cancelMatch = () => {
  clearInterval(countdownTimer)
  showMatchDialog.value = false
  ElMessage.info('已取消匹配')
}

// 进入对战
const enterBattle = () => {
  clearInterval(countdownTimer)
  showMatchDialog.value = false
  router.push({
    name: 'pk-battle',
    params: {
      mode: selectedMode.value,
      subject: selectedSubject.value
    }
  })
}

// 显示战绩
const showMyRecord = () => {
  router.push('/pk/record')
}

// 查看对战详情
const viewBattleDetail = (battle) => {
  ElMessageBox.alert(`
    对战时间: ${battle.time}
    对手: ${battle.opponent}
    比分: ${battle.myScore} : ${battle.opponentScore}
    结果: ${battle.result === 'win' ? '胜利' : battle.result === 'lose' ? '失败' : '平局'}
    ${battle.result === 'win' ? `获得积分: +${battle.reward}` : ''}
  `, '对战详情', {
    confirmButtonText: '关闭'
  })
}

// 更新在线人数
const updateOnlineCount = () => {
  // 模拟在线人数变化
  const change = Math.floor(Math.random() * 10) - 5
  onlineCount.value = Math.max(100, onlineCount.value + change)
}

onMounted(() => {
  // 定时更新在线人数
  setInterval(updateOnlineCount, 5000)

  // 加载用户统计
  loadUserStats()
})

onUnmounted(() => {
  if (countdownTimer) {
    clearInterval(countdownTimer)
  }
})

const loadUserStats = async () => {
  try {
    const res = await request.get('/pk/stats')
    userStats.value = res.stats
    recentBattles.value = res.recentBattles
    currentUser.value = res.user
  } catch (error) {
    console.error('Failed to load user stats:', error)
  }
}
</script>

<style scoped>
.pk-battle-lobby {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding-bottom: 40px;
}

/* 头部 */
.lobby-header {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  padding: 24px 0;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.header-content {
  max-width: 1000px;
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.title-section {
  display: flex;
  align-items: center;
  gap: 12px;
}

.battle-icon {
  font-size: 48px;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.1); }
}

.title-section h1 {
  font-size: 32px;
  color: white;
  margin: 0;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
}

.user-stats {
  display: flex;
  gap: 20px;
}

.stat-item {
  background: white;
  padding: 12px 20px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
}

.stat-item .icon {
  font-size: 24px;
}

.stat-item .value {
  font-size: 20px;
  font-weight: bold;
  color: #667eea;
}

.stat-item .label {
  font-size: 12px;
  color: #999;
}

/* 主内容 */
.lobby-content {
  max-width: 1000px;
  margin: 0 auto;
  padding: 24px;
}

.section-title {
  font-size: 20px;
  color: white;
  margin: 0 0 20px 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 模式选择 */
.mode-section {
  margin-bottom: 32px;
}

.mode-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
}

.mode-card {
  background: white;
  border-radius: 16px;
  padding: 32px 24px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  position: relative;
  overflow: hidden;
}

.mode-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
  transform: scaleX(0);
  transition: transform 0.3s ease;
}

.mode-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
}

.mode-card.active::before {
  transform: scaleX(1);
}

.mode-card.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.mode-icon {
  font-size: 48px;
  margin-bottom: 12px;
}

.mode-name {
  font-size: 20px;
  font-weight: bold;
  margin-bottom: 8px;
}

.mode-desc {
  font-size: 14px;
  color: #666;
  margin-bottom: 12px;
}

.mode-card.active .mode-desc {
  color: rgba(255, 255, 255, 0.8);
}

.mode-reward {
  font-size: 16px;
  font-weight: bold;
  color: #FFD700;
  margin-bottom: 8px;
}

.mode-duration {
  font-size: 12px;
  color: #999;
}

.mode-card.active .mode-duration {
  color: rgba(255, 255, 255, 0.7);
}

/* 对手选择 */
.opponent-section {
  margin-bottom: 32px;
}

.opponent-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
}

.opponent-card {
  background: white;
  border-radius: 16px;
  padding: 32px 24px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  border: 2px solid transparent;
}

.opponent-card:hover {
  border-color: #667eea;
  transform: translateY(-4px);
}

.opponent-card.active {
  border-color: #667eea;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%);
}

.opponent-icon {
  font-size: 48px;
  margin-bottom: 12px;
}

.opponent-name {
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 8px;
}

.opponent-info {
  font-size: 14px;
  color: #666;
  margin-bottom: 12px;
}

.online-count,
.friend-count,
.class-count {
  font-size: 12px;
  color: #999;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #67c23a;
  animation: blink 1.5s infinite;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

/* 学科选择 */
.subject-section {
  margin-bottom: 32px;
}

.subject-selector :deep(.el-radio-group) {
  display: flex;
  width: 100%;
  background: white;
  border-radius: 12px;
  padding: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.subject-selector :deep(.el-radio-button) {
  flex: 1;
  margin: 0;
}

.subject-selector :deep(.el-radio-button__inner) {
  width: 100%;
  border: none;
  border-radius: 8px;
  padding: 16px;
  font-size: 16px;
  font-weight: 600;
}

.subject-icon {
  font-size: 20px;
  margin-right: 8px;
}

/* 操作按钮 */
.action-buttons {
  display: flex;
  gap: 16px;
  margin-bottom: 32px;
}

.start-btn {
  flex: 2;
  height: 56px;
  font-size: 20px;
  font-weight: bold;
  background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
  border: none;
  color: #8B4513;
}

.start-btn:hover {
  background: linear-gradient(135deg, #FFCC5C 0%, #FF8C00 100%);
}

.action-buttons .el-button:not(.start-btn) {
  flex: 1;
  height: 56px;
  font-size: 16px;
}

.btn-icon {
  font-size: 24px;
  margin-right: 8px;
}

/* 最近战绩 */
.recent-battles {
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.battles-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.battle-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background: #f5f7fa;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.battle-item:hover {
  background: #e9ecef;
  transform: translateX(4px);
}

.battle-result {
  padding: 6px 12px;
  border-radius: 8px;
  font-weight: bold;
  font-size: 14px;
  min-width: 60px;
  text-align: center;
}

.battle-result.win {
  background: linear-gradient(135deg, #67c23a 0%, #85ce61 100%);
  color: white;
}

.battle-result.lose {
  background: linear-gradient(135deg, #f56c6c 0%, #f78989 100%);
  color: white;
}

.battle-result.draw {
  background: linear-gradient(135deg, #909399 0%, #a6a9ad 100%);
  color: white;
}

.battle-info {
  flex: 1;
}

.battle-opponent {
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
}

.battle-score {
  font-size: 14px;
  color: #666;
}

.battle-time {
  font-size: 12px;
  color: #999;
}

.battle-reward {
  font-weight: bold;
  color: #FFD700;
  font-size: 16px;
}

/* 匹配弹窗 */
.match-content {
  text-align: center;
  padding: 20px;
}

.match-players {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 32px;
  margin-bottom: 32px;
}

.player {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.player-name {
  font-size: 18px;
  font-weight: bold;
  color: #333;
}

.player-level {
  font-size: 14px;
  color: #999;
}

.vs-text {
  font-size: 32px;
  font-weight: bold;
  color: #667eea;
  animation: vsPulse 1s infinite;
}

@keyframes vsPulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.2); }
}

.countdown {
  font-size: 24px;
  font-weight: bold;
  color: #667eea;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .header-content {
    flex-direction: column;
    gap: 16px;
  }

  .user-stats {
    flex-wrap: wrap;
    justify-content: center;
  }

  .mode-grid,
  .opponent-grid {
    grid-template-columns: 1fr;
  }

  .action-buttons {
    flex-direction: column;
  }

  .start-btn {
    width: 100%;
  }
}
</style>