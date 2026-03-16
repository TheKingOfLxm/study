<template>
  <div class="ranking-list">
    <!-- 顶部标题 -->
    <header class="ranking-header">
      <div class="header-content">
        <div class="title-section">
          <div class="trophy-icon">🏆</div>
          <h1>排行榜</h1>
        </div>
        <div class="user-rank">
          <div class="my-rank">
            <span class="label">我的排名</span>
            <span class="rank-number">#{{ myRanking.rank }}</span>
          </div>
          <div class="my-points">
            <span class="star">⭐</span>
            <span>{{ myRanking.points }}</span>
          </div>
        </div>
      </div>
    </header>

    <main class="ranking-content">
      <!-- 排行榜切换标签 -->
      <div class="ranking-tabs">
        <el-radio-group v-model="activeTab" @change="handleTabChange">
          <el-radio-button value="global">
            <span class="tab-icon">🌍</span>
            全球排行
          </el-radio-button>
          <el-radio-button value="friends">
            <span class="tab-icon">👥</span>
            好友排行
          </el-radio-button>
          <el-radio-button value="class">
            <span class="tab-icon">🏫</span>
            班级排行
          </el-radio-button>
        </el-radio-group>
      </div>

      <!-- 筛选器 -->
      <div class="ranking-filters">
        <el-select v-model="timeFilter" placeholder="时间范围" size="large" @change="loadRankings">
          <el-option label="本周" value="week" />
          <el-option label="本月" value="month" />
          <el-option label="总榜" value="all" />
        </el-select>
        <el-select v-model="gradeFilter" placeholder="年级" size="large" @change="loadRankings">
          <el-option label="全部年级" value="all" />
          <el-option label="一年级" value="1" />
          <el-option label="二年级" value="2" />
          <el-option label="三年级" value="3" />
          <el-option label="四年级" value="4" />
          <el-option label="五年级" value="5" />
          <el-option label="六年级" value="6" />
        </el-select>
      </div>

      <!-- 前三名特殊展示 -->
      <div class="top-three-section" v-if="rankings.length >= 3">
        <div class="podium">
          <!-- 第二名 -->
          <div class="podium-item second">
            <div class="rank-badge silver">🥈</div>
            <el-avatar :size="60" :src="rankings[1]?.avatar">
              {{ rankings[1]?.nickname?.charAt(0) }}
            </el-avatar>
            <div class="player-info">
              <div class="player-name">{{ rankings[1]?.nickname }}</div>
              <div class="player-level">Lv.{{ rankings[1]?.level }}</div>
              <div class="player-points">{{ rankings[1]?.points }}分</div>
            </div>
            <div class="player-pet">{{ getPetEmoji(rankings[1]?.petType, rankings[1]?.petStage) }}</div>
            <div class="progress-info">
              <span class="week-change" v-if="rankings[1]?.weekChange">
                <el-icon>
                  <Top v-if="rankings[1]?.weekChange > 0" />
                  <Bottom v-else />
                </el-icon>
                {{ rankings[1]?.weekChange > 0 ? '+' : '' }}{{ rankings[1]?.weekChange }}
              </span>
            </div>
          </div>

          <!-- 第一名 -->
          <div class="podium-item first">
            <div class="rank-badge gold">🥇</div>
            <div class="crown">👑</div>
            <el-avatar :size="80" :src="rankings[0]?.avatar">
              {{ rankings[0]?.nickname?.charAt(0) }}
            </el-avatar>
            <div class="player-info">
              <div class="player-name">{{ rankings[0]?.nickname }}</div>
              <div class="player-level">Lv.{{ rankings[0]?.level }}</div>
              <div class="player-points">{{ rankings[0]?.points }}分</div>
            </div>
            <div class="player-pet large">{{ getPetEmoji(rankings[0]?.petType, rankings[0]?.petStage) }}</div>
            <div class="progress-info">
              <span class="win-rate">胜率 {{ rankings[0]?.winRate }}%</span>
              <span class="week-change" v-if="rankings[0]?.weekChange">
                <el-icon>
                  <Top v-if="rankings[0]?.weekChange > 0" />
                  <Bottom v-else />
                </el-icon>
                {{ rankings[0]?.weekChange > 0 ? '+' : '' }}{{ rankings[0]?.weekChange }}
              </span>
            </div>
          </div>

          <!-- 第三名 -->
          <div class="podium-item third">
            <div class="rank-badge bronze">🥉</div>
            <el-avatar :size="60" :src="rankings[2]?.avatar">
              {{ rankings[2]?.nickname?.charAt(0) }}
            </el-avatar>
            <div class="player-info">
              <div class="player-name">{{ rankings[2]?.nickname }}</div>
              <div class="player-level">Lv.{{ rankings[2]?.level }}</div>
              <div class="player-points">{{ rankings[2]?.points }}分</div>
            </div>
            <div class="player-pet">{{ getPetEmoji(rankings[2]?.petType, rankings[2]?.petStage) }}</div>
            <div class="progress-info">
              <span class="week-change" v-if="rankings[2]?.weekChange">
                <el-icon>
                  <Top v-if="rankings[2]?.weekChange > 0" />
                  <Bottom v-else />
                </el-icon>
                {{ rankings[2]?.weekChange > 0 ? '+' : '' }}{{ rankings[2]?.weekChange }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- 其他排名列表 -->
      <div class="ranking-list-section">
        <div
          class="ranking-item"
          v-for="(player, index) in otherRankings"
          :key="player.id"
          :class="{ 'is-me': player.isMe }"
        >
          <div class="rank-number">{{ player.rank }}</div>
          <el-avatar :size="48" :src="player.avatar">
            {{ player.nickname?.charAt(0) }}
          </el-avatar>
          <div class="player-details">
            <div class="player-header">
              <span class="player-name">{{ player.nickname }}</span>
              <el-tag :type="getLevelType(player.level)" size="small">
                Lv.{{ player.level }}
              </el-tag>
            </div>
            <div class="player-stats">
              <span class="points">{{ player.points }}分</span>
              <span class="pet-icon">{{ getPetEmoji(player.petType, player.petStage) }}</span>
            </div>
            <div class="player-progress" v-if="player.weekChange !== undefined || player.winRate">
              <span class="win-rate" v-if="player.winRate">胜率 {{ player.winRate }}%</span>
              <span class="week-change" :class="{ up: player.weekChange > 0, down: player.weekChange < 0 }">
                <el-icon>
                  <Top v-if="player.weekChange > 0" />
                  <Bottom v-else-if="player.weekChange < 0" />
                  <Minus v-else />
                </el-icon>
                {{ player.weekChange > 0 ? '+' : '' }}{{ player.weekChange || 0 }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- 加载更多 -->
      <div class="load-more" v-if="hasMore">
        <el-button @click="loadMore" :loading="loading">
          加载更多
        </el-button>
      </div>
    </main>

    <!-- 排行榜详情弹窗 -->
    <el-dialog v-model="showDetail" title="玩家详情" width="500px">
      <div class="player-detail" v-if="selectedPlayer">
        <div class="detail-header">
          <el-avatar :size="80" :src="selectedPlayer.avatar">
            {{ selectedPlayer.nickname?.charAt(0) }}
          </el-avatar>
          <div class="header-info">
            <h3>{{ selectedPlayer.nickname }}</h3>
            <el-tag :type="getLevelType(selectedPlayer.level)">
              Lv.{{ selectedPlayer.level }} {{ getLevelName(selectedPlayer.level) }}
            </el-tag>
          </div>
        </div>
        <div class="detail-stats">
          <div class="stat-item">
            <span class="label">总积分</span>
            <span class="value">{{ selectedPlayer.points }}</span>
          </div>
          <div class="stat-item">
            <span class="label">胜率</span>
            <span class="value">{{ selectedPlayer.winRate }}%</span>
          </div>
          <div class="stat-item">
            <span class="label">PK场次</span>
            <span class="value">{{ selectedPlayer.battleCount }}</span>
          </div>
          <div class="stat-item">
            <span class="label">连续获胜</span>
            <span class="value">{{ selectedPlayer.winStreak }}</span>
          </div>
        </div>
        <div class="detail-pet">
          <h4>学习伙伴</h4>
          <div class="pet-display">
            <span class="pet-emoji large">{{ getPetEmoji(selectedPlayer.petType, selectedPlayer.petStage) }}</span>
            <span class="pet-name">{{ getPetName(selectedPlayer.petStage) }}</span>
          </div>
        </div>
        <div class="detail-achievements">
          <h4>成就徽章</h4>
          <div class="achievements-grid">
            <span v-for="badge in selectedPlayer.badges" :key="badge" class="badge">
              {{ badge }}
            </span>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Top, Bottom, Minus } from '@element-plus/icons-vue'
import request from '../../api/request'

// 响应式数据
const activeTab = ref('global')
const timeFilter = ref('week')
const gradeFilter = ref('all')
const rankings = ref([])
const myRanking = ref({
  rank: 15,
  points: 850
})
const loading = ref(false)
const hasMore = ref(true)
const showDetail = ref(false)
const selectedPlayer = ref(null)

// 计算属性
const otherRankings = computed(() => {
  return rankings.value.slice(3)
})

// 获取宠物图标
const getPetEmoji = (type, stage) => {
  const petEmojis = {
    1: '🥚',    // 龙蛋宝宝
    2: '🐲',    // 火焰幼龙
    3: '🔥',    // 成长火龙
    4: '🐉',    // 烈焰龙
    5: '👑',    // 炎龙骑士
    6: '🌟'     // 远古炎龙皇
  }
  return petEmojis[stage] || '🥚'
}

// 获取宠物名称
const getPetName = (stage) => {
  const names = {
    1: '龙蛋宝宝',
    2: '火焰幼龙',
    3: '成长火龙',
    4: '烈焰龙',
    5: '炎龙骑士',
    6: '远古炎龙皇'
  }
  return names[stage] || '龙蛋宝宝'
}

// 获取等级类型
const getLevelType = (level) => {
  if (level >= 25) return 'danger'
  if (level >= 20) return 'warning'
  if (level >= 15) return 'success'
  if (level >= 10) return 'info'
  return ''
}

// 获取等级名称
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

// 处理标签切换
const handleTabChange = () => {
  loadRankings()
}

// 获取后端API路径
const getApiEndpoint = () => {
  const endpointMap = {
    'global': '/ranking/leaderboard',
    'friends': '/ranking/friends',
    'class': '/ranking/class'
  }
  return endpointMap[activeTab.value] || '/ranking/leaderboard'
}

// 加载排行榜数据
const loadRankings = async () => {
  loading.value = true
  try {
    const endpoint = getApiEndpoint()
    const params = {
      type: 'points',
      period: timeFilter.value === 'all' ? 'all' : timeFilter.value
    }

    if (activeTab.value === 'class' && gradeFilter.value) {
      params.grade = gradeFilter.value
    }

    const res = await request.get(endpoint, { params })
    // 确保数据正确解析
    if (res && res.leaderboard) {
      rankings.value = res.leaderboard.map(player => ({
        ...player,
        nickname: player.nickname || '未知用户',
        level: player.level || 1,
        points: player.points || 0
      }))
    } else {
      rankings.value = []
    }
    hasMore.value = false
  } catch (error) {
    console.error('加载排行榜失败:', error)
    ElMessage.error('加载排行榜失败')
    rankings.value = []
  } finally {
    loading.value = false
  }
}

// 加载更多
const loadMore = async () => {
  loading.value = true
  try {
    const endpoint = getApiEndpoint()
    const res = await request.get(endpoint, {
      params: {
        type: 'points',
        period: timeFilter.value,
        grade: gradeFilter.value,
        offset: rankings.value.length
      }
    })
    rankings.value.push(...(res.leaderboard || []))
    hasMore.value = false
  } catch (error) {
    ElMessage.error('加载更多失败')
  } finally {
    loading.value = false
  }
}

// 显示玩家详情
const showPlayerDetail = (player) => {
  selectedPlayer.value = player
  showDetail.value = true
}

onMounted(() => {
  loadRankings()
})
</script>

<style scoped>
.ranking-list {
  min-height: 100vh;
  background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
  padding-bottom: 40px;
}

/* 头部 */
.ranking-header {
  background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
  padding: 24px 0;
  box-shadow: 0 4px 20px rgba(255, 215, 0, 0.3);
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

.trophy-icon {
  font-size: 48px;
  animation: bounce 2s infinite;
}

@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

.title-section h1 {
  font-size: 32px;
  color: white;
  margin: 0;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
}

.user-rank {
  display: flex;
  gap: 16px;
  align-items: center;
}

.my-rank {
  background: white;
  padding: 12px 20px;
  border-radius: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
}

.my-rank .label {
  font-size: 12px;
  color: #999;
}

.my-rank .rank-number {
  font-size: 20px;
  font-weight: bold;
  color: #FFA500;
}

.my-points {
  display: flex;
  align-items: center;
  gap: 8px;
  background: linear-gradient(135deg, #FFE66D 0%, #FFCC5C 100%);
  padding: 12px 20px;
  border-radius: 20px;
  font-weight: bold;
  font-size: 18px;
  color: #8B4513;
  box-shadow: 0 4px 15px rgba(255, 204, 92, 0.4);
}

.my-points .star {
  font-size: 20px;
}

/* 主内容 */
.ranking-content {
  max-width: 1000px;
  margin: 0 auto;
  padding: 24px;
}

/* 标签切换 */
.ranking-tabs {
  margin-bottom: 24px;
}

.ranking-tabs :deep(.el-radio-group) {
  display: flex;
  width: 100%;
  background: white;
  border-radius: 12px;
  padding: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.ranking-tabs :deep(.el-radio-button) {
  flex: 1;
  margin: 0;
}

.ranking-tabs :deep(.el-radio-button__inner) {
  width: 100%;
  border: none;
  border-radius: 8px;
  padding: 16px;
  font-size: 16px;
  font-weight: 600;
}

.tab-icon {
  font-size: 20px;
  margin-right: 8px;
}

/* 筛选器 */
.ranking-filters {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
}

.ranking-filters .el-select {
  flex: 1;
}

/* 前三名展示 */
.top-three-section {
  margin-bottom: 32px;
}

.podium {
  display: flex;
  justify-content: center;
  align-items: flex-end;
  gap: 20px;
  padding: 40px 20px;
  background: white;
  border-radius: 20px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
}

.podium-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 20px;
  border-radius: 16px;
  transition: all 0.3s ease;
  cursor: pointer;
  position: relative;
}

.podium-item:hover {
  transform: translateY(-8px);
}

.podium-item.first {
  background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
  padding: 30px;
  order: 2;
}

.podium-item.second {
  background: linear-gradient(135deg, #C0C0C0 0%, #A8A8A8 100%);
  order: 1;
  height: 280px;
}

.podium-item.third {
  background: linear-gradient(135deg, #CD7F32 0%, #B8860B 100%);
  order: 3;
  height: 260px;
}

.rank-badge {
  font-size: 48px;
  margin-bottom: 8px;
}

.crown {
  font-size: 40px;
  animation: float 3s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

.podium-item .player-info {
  text-align: center;
  color: white;
}

.player-name {
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 4px;
}

.player-level {
  font-size: 14px;
  opacity: 0.9;
  margin-bottom: 4px;
}

.player-points {
  font-size: 20px;
  font-weight: bold;
}

.player-pet {
  font-size: 36px;
  margin: 8px 0;
}

.player-pet.large {
  font-size: 48px;
}

.progress-info {
  display: flex;
  gap: 8px;
  font-size: 12px;
}

.win-rate {
  background: rgba(255, 255, 255, 0.3);
  padding: 4px 8px;
  border-radius: 8px;
}

.week-change {
  display: flex;
  align-items: center;
  gap: 4px;
  background: rgba(255, 255, 255, 0.3);
  padding: 4px 8px;
  border-radius: 8px;
}

/* 排名列表 */
.ranking-list-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ranking-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 20px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
  transition: all 0.3s ease;
  cursor: pointer;
}

.ranking-item:hover {
  transform: translateX(8px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12);
}

.ranking-item.is-me {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.ranking-item.is-me .player-name,
.ranking-item.is-me .points {
  color: white;
}

.rank-number {
  font-size: 24px;
  font-weight: bold;
  color: #FFA500;
  min-width: 40px;
  text-align: center;
}

.player-details {
  flex: 1;
}

.player-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.player-details .player-name {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.player-stats {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 14px;
  color: #666;
}

.player-stats .points {
  font-weight: bold;
  color: #FFA500;
}

.pet-icon {
  font-size: 20px;
}

.player-progress {
  display: flex;
  gap: 8px;
  margin-top: 4px;
  font-size: 12px;
}

.week-change {
  display: flex;
  align-items: center;
  gap: 4px;
}

.week-change.up {
  color: #67c23a;
}

.week-change.down {
  color: #f56c6c;
}

/* 加载更多 */
.load-more {
  text-align: center;
  margin-top: 24px;
}

.load-more .el-button {
  width: 200px;
}

/* 玩家详情弹窗 */
.player-detail {
  padding: 20px;
}

.detail-header {
  display: flex;
  gap: 16px;
  align-items: center;
  margin-bottom: 24px;
}

.header-info h3 {
  margin: 0 0 8px 0;
  font-size: 20px;
}

.detail-stats {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  padding: 16px;
  background: #f5f7fa;
  border-radius: 12px;
}

.stat-item .label {
  color: #666;
}

.stat-item .value {
  font-weight: bold;
  color: #FFA500;
}

.detail-pet,
.detail-achievements {
  margin-bottom: 24px;
}

.detail-pet h4,
.detail-achievements h4 {
  margin: 0 0 12px 0;
  font-size: 16px;
  color: #333;
}

.pet-display {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  color: white;
}

.pet-emoji {
  font-size: 32px;
}

.pet-emoji.large {
  font-size: 48px;
}

.pet-name {
  font-weight: bold;
}

.achievements-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.badge {
  font-size: 32px;
  padding: 8px;
  background: #f5f7fa;
  border-radius: 12px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .header-content {
    flex-direction: column;
    gap: 16px;
  }

  .podium {
    flex-direction: column;
    align-items: center;
  }

  .podium-item.first,
  .podium-item.second,
  .podium-item.third {
    order: initial;
    height: auto;
    width: 100%;
  }

  .ranking-filters {
    flex-direction: column;
  }

  .rank-number {
    font-size: 20px;
    min-width: 30px;
  }
}
</style>