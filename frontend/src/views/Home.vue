<template>
  <div class="home-container">
    <!-- 顶部导航 -->
    <header class="header">
      <div class="header-content">
        <div class="logo-section">
          <div class="logo-wrapper">
            <svg class="logo" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="headerLogoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#667eea"/>
                  <stop offset="100%" stop-color="#764ba2"/>
                </linearGradient>
              </defs>
              <circle cx="50" cy="50" r="45" fill="url(#headerLogoGrad)"/>
              <text x="50" y="68" font-size="45" text-anchor="middle">🐉</text>
            </svg>
          </div>
          <span class="app-name">学霸小助手</span>
        </div>
        <div class="user-section">
          <div class="points-badge">
            <span class="star">⭐</span>
            <span>{{ userStore.points }}</span>
          </div>
          <el-dropdown @command="handleCommand">
            <div class="avatar-section">
              <el-avatar :size="40" :src="userStore.user?.avatar">
                {{ userStore.user?.nickname?.charAt(0) || 'U' }}
              </el-avatar>
              <span class="nickname">{{ userStore.user?.nickname || '用户' }}</span>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">个人中心</el-dropdown-item>
                <el-dropdown-item command="parent">家长端</el-dropdown-item>
                <el-dropdown-item command="settings">设置</el-dropdown-item>
                <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>
    </header>

    <!-- 主要内容 -->
    <main class="main-content">
      <!-- 宠物区域 -->
      <section class="pet-section">
        <div class="pet-card card">
          <div class="pet-header">
            <h2>我的学习伙伴</h2>
            <el-tag :type="getLevelType(userStore.level)" size="large">
              Lv.{{ userStore.level }} {{ getLevelName(userStore.level) }}
            </el-tag>
          </div>

          <div class="pet-display-area" @click="handlePetClick">
            <PetDisplay
              v-if="petData"
              :pet="petData"
              :stage="petData.stage"
              :scale="1.2"
              @click="handlePetClick"
            />
            <div v-else class="pet-loading">加载中...</div>
          </div>

          <!-- 宠物状态 -->
          <div v-if="petData" class="pet-status">
            <div class="status-item">
              <span class="status-icon">🍖</span>
              <div class="status-bar">
                <div class="status-bar-fill hunger" :style="{ width: petData.hunger + '%' }"></div>
              </div>
              <span class="status-value">{{ petData.hunger }}%</span>
            </div>
            <div class="status-item">
              <span class="status-icon">❤️</span>
              <div class="status-bar">
                <div class="status-bar-fill happiness" :style="{ width: petData.happiness + '%' }"></div>
              </div>
              <span class="status-value">{{ petData.happiness }}%</span>
            </div>
            <div class="status-item">
              <span class="status-icon">⭐</span>
              <div class="status-bar">
                <div class="status-bar-fill growth" :style="{ width: growthProgress + '%' }"></div>
              </div>
              <span class="status-value">{{ petData.growth }}</span>
            </div>
          </div>

          <!-- 宠物操作 -->
          <div class="pet-actions">
            <el-button type="primary" @click="handleFeed" :disabled="petData?.hunger >= 100">
              🍖 喂食
            </el-button>
            <el-button type="success" @click="handlePlay" :disabled="petData?.hunger < 20">
              🎮 玩耍
            </el-button>
            <el-button @click="showEvolutionDialog = true">
              📈 进化
            </el-button>
          </div>
        </div>

        <!-- 每日打卡 -->
        <div class="check-in-card card">
          <div class="check-in-header">
            <h3>每日打卡</h3>
            <el-tag type="success" v-if="todayChecked">已打卡</el-tag>
          </div>
          <div class="check-in-info">
            <p>连续打卡 <strong>{{ consecutiveDays }}</strong> 天</p>
            <p class="tip">坚持打卡，获得更多积分！</p>
          </div>
          <el-button
            v-if="!todayChecked"
            type="primary"
            size="large"
            class="check-in-btn"
            @click="handleCheckIn"
            :loading="checkInLoading"
          >
            立即打卡 +10积分
          </el-button>
        </div>
      </section>

      <!-- 学习模块 -->
      <section class="subjects-section">
        <h2 class="section-title">开始学习</h2>
        <div class="subject-grid">
          <router-link to="/chinese" class="subject-card card chinese">
            <div class="subject-icon">📜</div>
            <div class="subject-title">语文</div>
            <div class="subject-desc">古诗、成语学习</div>
          </router-link>

          <router-link to="/math" class="subject-card card math">
            <div class="subject-icon">🧮</div>
            <div class="subject-title">数学</div>
            <div class="subject-desc">口算、应用题</div>
          </router-link>

          <router-link to="/english" class="subject-card card english">
            <div class="subject-icon">🔤</div>
            <div class="subject-title">英语</div>
            <div class="subject-desc">单词、发音</div>
          </router-link>
        </div>
      </section>

      <!-- 每周挑战 -->
      <section class="challenges-section">
        <div class="section-header">
          <h2 class="section-title">每周挑战</h2>
          <router-link to="/challenges" class="view-all">查看全部 →</router-link>
        </div>
        <div class="challenge-list">
          <div
            v-for="challenge in weeklyChallenges"
            :key="challenge.id"
            class="challenge-item card"
            :class="{ completed: challenge.completed }"
          >
            <div class="challenge-info">
              <div class="challenge-name">{{ challenge.name }}</div>
              <div class="challenge-desc">{{ challenge.description }}</div>
            </div>
            <div class="challenge-progress">
              <el-progress
                :percentage="challenge.progress"
                :color="challenge.completed ? '#67c23a' : '#409eff'"
              />
              <div class="challenge-reward">+{{ challenge.reward }}积分</div>
            </div>
          </div>
        </div>
      </section>

      <!-- 更多功能 -->
      <section class="more-features-section">
        <h2 class="section-title">更多功能</h2>
        <div class="feature-grid">
          <router-link to="/ranking" class="feature-card card ranking">
            <div class="feature-icon">🏆</div>
            <div class="feature-title">排行榜</div>
            <div class="feature-desc">看看谁是学习达人</div>
          </router-link>

          <router-link to="/pk/lobby" class="feature-card card pk">
            <div class="feature-icon">⚔️</div>
            <div class="feature-title">PK对战</div>
            <div class="feature-desc">挑战好友一决高下</div>
          </router-link>

          <router-link to="/wrong-questions" class="feature-card card wrong">
            <div class="feature-icon">📝</div>
            <div class="feature-title">错题本</div>
            <div class="feature-desc">攻克薄弱知识点</div>
          </router-link>

          <router-link to="/membership" class="feature-card card vip">
            <div class="feature-icon">💎</div>
            <div class="feature-title">会员中心</div>
            <div class="feature-desc">解锁更多特权</div>
          </router-link>
        </div>
      </section>
    </main>

    <!-- 进化对话框 -->
    <el-dialog v-model="showEvolutionDialog" title="进化之路" width="500px">
      <div class="evolution-content">
        <div v-for="(stage, index) in evolutionStages" :key="index" class="evolution-stage" :class="{ current: stage.current, locked: stage.locked }">
          <div class="stage-number">{{ index + 1 }}</div>
          <div class="stage-info">
            <div class="stage-name">{{ stage.name }}</div>
            <div class="stage-requirement">需要 {{ stage.minGrowth }} 成长值</div>
          </div>
          <div class="stage-status">
            <span v-if="stage.current">当前</span>
            <span v-else-if="stage.locked">🔒</span>
            <span v-else>✅</span>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '../stores/user'
import PetDisplay from '../components/pet/PetDisplay.vue'
import request from '../api/request'

const router = useRouter()
const userStore = useUserStore()

const petData = ref(null)
const todayChecked = ref(false)
const consecutiveDays = ref(0)
const checkInLoading = ref(false)
const showEvolutionDialog = ref(false)
const weeklyChallenges = ref([])

const growthProgress = computed(() => {
  if (!petData.value) return 0
  // TODO: 计算成长进度
  return Math.min(100, petData.value.growth / 10)
})

const evolutionStages = computed(() => {
  const stages = [
    { name: '龙蛋宝宝', minGrowth: 0 },
    { name: '火焰幼龙', minGrowth: 50 },
    { name: '成长火龙', minGrowth: 150 },
    { name: '烈焰龙', minGrowth: 300 },
    { name: '炎龙骑士', minGrowth: 500 },
    { name: '远古炎龙皇', minGrowth: 1000 }
  ]

  return stages.map((stage, index) => ({
    ...stage,
    current: index + 1 === petData.value?.stage,
    locked: petData.value?.growth < stage.minGrowth
  }))
})

const getLevelType = (level) => {
  if (level >= 25) return 'danger'
  if (level >= 20) return 'warning'
  if (level >= 15) return 'success'
  if (level >= 10) return 'info'
  return ''
}

const getLevelName = (level) => {
  const names = {
    1: '学习萌新',
    5: '知识学徒',
    10: '学海小将',
    15: '智慧勇士',
    20: '学霸大师',
    25: '超级学霸',
    30: '知识传说'
  }
  for (const [lvl, name] of Object.entries(names).sort((a, b) => b[0] - a[0])) {
    if (level >= lvl) return name
  }
  return '学习萌新'
}

const handleCommand = (command) => {
  switch (command) {
    case 'profile':
      router.push('/profile')
      break
    case 'parent':
      router.push('/parent/dashboard')
      break
    case 'settings':
      router.push('/settings')
      break
    case 'logout':
      ElMessageBox.confirm('确定要退出登录吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        userStore.logout()
        router.push('/login')
      })
      break
  }
}

const handlePetClick = () => {
  if (petData.value?.hunger < 30) {
    ElMessage.warning('宠物太饿了，快去喂食吧！')
  } else if (petData.value?.happiness < 30) {
    ElMessage.info('宠物有点无聊，陪它玩玩吧！')
  }
}

const handleFeed = async () => {
  try {
    const res = await request.post('/pet/feed', { foodType: 'apple' })
    petData.value = { ...petData.value, ...res }
    userStore.addPoints(-res.cost)
    ElMessage.success(res.message)
    if (res.evolved) {
      ElMessage.success('🎉 宠物进化了！')
    }
  } catch (error) {
    // Error handled
  }
}

const handlePlay = async () => {
  try {
    const res = await request.post('/pet/play')
    petData.value = { ...petData.value, ...res }
    ElMessage.success(res.message)
  } catch (error) {
    // Error handled
  }
}

const handleCheckIn = async () => {
  checkInLoading.value = true
  try {
    const res = await request.post('/user/check-in')
    todayChecked.value = true
    consecutiveDays.value = res.consecutiveDays
    userStore.addPoints(res.bonusPoints)
    ElMessage.success(res.message)
  } catch (error) {
    // Error handled
  } finally {
    checkInLoading.value = false
  }
}

const loadPetData = async () => {
  try {
    const res = await request.get('/pet/status')
    petData.value = res.pet
    userStore.updatePet(res.pet)
  } catch (error) {
    console.error('Failed to load pet data:', error)
  }
}

const loadWeeklyChallenges = async () => {
  try {
    const res = await request.get('/challenge/weekly')
    weeklyChallenges.value = res.challenges.slice(0, 3)
  } catch (error) {
    console.error('Failed to load challenges:', error)
  }
}

onMounted(async () => {
  if (!userStore.isLoggedIn) {
    router.push('/login')
    return
  }

  await Promise.all([
    loadPetData(),
    loadWeeklyChallenges()
  ])
})
</script>

<style scoped>
.home-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  padding-bottom: 40px;
}

.header {
  background: white;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  position: sticky;
  top: 0;
  z-index: 100;
}

.header-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 16px 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.logo-section {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-wrapper {
  display: flex;
  align-items: center;
}

.logo {
  width: 40px;
  height: 40px;
}

.app-name {
  font-size: 20px;
  font-weight: bold;
  color: #333;
}

.user-section {
  display: flex;
  align-items: center;
  gap: 16px;
}

.points-badge {
  display: flex;
  align-items: center;
  gap: 8px;
  background: linear-gradient(135deg, #FFE66D 0%, #FFCC5C 100%);
  padding: 8px 16px;
  border-radius: 20px;
  font-weight: bold;
  font-size: 16px;
  box-shadow: 0 2px 8px rgba(255, 204, 92, 0.4);
}

.star {
  font-size: 18px;
}

.avatar-section {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
}

.nickname {
  font-size: 16px;
  color: #333;
}

.main-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
}

.pet-section {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 24px;
  margin-bottom: 32px;
}

.pet-card {
  padding: 32px;
}

.pet-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.pet-header h2 {
  font-size: 24px;
  color: #333;
}

.pet-display-area {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 250px;
  margin-bottom: 24px;
  cursor: pointer;
}

.pet-status {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 24px;
}

.status-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.status-icon {
  font-size: 24px;
  width: 32px;
  text-align: center;
}

.status-bar {
  flex: 1;
  height: 24px;
  background: #f0f0f0;
  border-radius: 12px;
  overflow: hidden;
  position: relative;
}

.status-bar-fill {
  height: 100%;
  border-radius: 12px;
  transition: width 0.3s ease;
}

.status-bar-fill.hunger {
  background: linear-gradient(90deg, #FF6B6B 0%, #FF8E8E 100%);
}

.status-bar-fill.happiness {
  background: linear-gradient(90deg, #FF6B6B 0%, #FFB6C1 100%);
}

.status-bar-fill.growth {
  background: linear-gradient(90deg, #FFE66D 0%, #FFCC5C 100%);
}

.status-value {
  font-weight: bold;
  min-width: 50px;
  text-align: right;
}

.pet-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
}

.check-in-card {
  padding: 24px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.check-in-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.check-in-info p {
  margin: 8px 0;
  font-size: 16px;
  color: #666;
}

.check-in-info strong {
  color: #409eff;
  font-size: 20px;
}

.tip {
  font-size: 14px !important;
  color: #999 !important;
}

.check-in-btn {
  margin-top: auto;
  height: 48px;
  font-size: 18px;
}

.section-title {
  font-size: 24px;
  color: #333;
  margin-bottom: 20px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.view-all {
  color: #409eff;
  text-decoration: none;
  font-size: 16px;
}

.subject-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  margin-bottom: 32px;
}

.subject-card {
  padding: 32px;
  text-align: center;
  text-decoration: none;
  color: inherit;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.subject-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.15);
}

.subject-card.chinese {
  background: linear-gradient(135deg, #FFB6C1 0%, #FF69B4 100%);
  color: white;
}

.subject-card.math {
  background: linear-gradient(135deg, #4ECDC4 0%, #44A08D 100%);
  color: white;
}

.subject-card.english {
  background: linear-gradient(135deg, #FFE66D 0%, #FFCC5C 100%);
  color: #333;
}

.subject-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.subject-title {
  font-size: 24px;
  font-weight: bold;
  margin-bottom: 8px;
}

.subject-desc {
  font-size: 16px;
  opacity: 0.9;
}

.challenge-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.challenge-item {
  padding: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 24px;
}

.challenge-item.completed {
  opacity: 0.6;
}

.challenge-info {
  flex: 1;
}

.challenge-name {
  font-size: 18px;
  font-weight: bold;
  color: #333;
  margin-bottom: 4px;
}

.challenge-desc {
  font-size: 14px;
  color: #999;
}

.challenge-progress {
  width: 200px;
  text-align: right;
}

.challenge-reward {
  margin-top: 8px;
  font-size: 14px;
  color: #FFCC5C;
  font-weight: bold;
}

.more-features-section {
  margin-top: 32px;
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}

.feature-card {
  padding: 24px;
  text-align: center;
  text-decoration: none;
  color: inherit;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.feature-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.15);
}

.feature-card.ranking {
  background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
  color: white;
}

.feature-card.pk {
  background: linear-gradient(135deg, #8B5CF6 0%, #6366F1 100%);
  color: white;
}

.feature-card.wrong {
  background: linear-gradient(135deg, #EF4444 0%, #DC2626 100%);
  color: white;
}

.feature-card.vip {
  background: linear-gradient(135deg, #60A5FA 0%, #3B82F6 100%);
  color: white;
}

.feature-icon {
  font-size: 48px;
  margin-bottom: 12px;
}

.feature-title {
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 6px;
}

.feature-desc {
  font-size: 14px;
  opacity: 0.9;
}

.evolution-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.evolution-stage {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  border-radius: 12px;
  background: #f5f7fa;
}

.evolution-stage.current {
  background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
  border: 2px solid #2196f3;
}

.evolution-stage.locked {
  opacity: 0.5;
}

.stage-number {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #2196f3;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 18px;
}

.stage-info {
  flex: 1;
}

.stage-name {
  font-size: 16px;
  font-weight: bold;
  color: #333;
}

.stage-requirement {
  font-size: 14px;
  color: #999;
}

.stage-status {
  font-size: 20px;
}

@media (max-width: 768px) {
  .pet-section {
    grid-template-columns: 1fr;
  }

  .subject-grid {
    grid-template-columns: 1fr;
  }

  .feature-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
