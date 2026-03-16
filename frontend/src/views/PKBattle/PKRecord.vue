<template>
  <div class="pk-record-page">
    <!-- 页面头部 -->
    <div class="page-header">
      <button class="back-btn" @click="$router.push('/pk/lobby')">
        <i class="arrow-left">←</i>
      </button>
      <h1 class="page-title">⚔️ 对战记录</h1>
      <div class="header-spacer"></div>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-cards">
      <div class="stat-card">
        <div class="stat-icon">🏆</div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.totalBattles }}</div>
          <div class="stat-label">总场次</div>
        </div>
      </div>
      <div class="stat-card win">
        <div class="stat-icon">✅</div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.wins }}</div>
          <div class="stat-label">胜利</div>
        </div>
      </div>
      <div class="stat-card loss">
        <div class="stat-icon">❌</div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.losses }}</div>
          <div class="stat-label">失败</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">📈</div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.winRate }}%</div>
          <div class="stat-label">胜率</div>
        </div>
      </div>
    </div>

    <!-- 筛选标签 -->
    <div class="filter-tabs">
      <button
        v-for="tab in filterTabs"
        :key="tab.value"
        :class="['filter-tab', { active: filter === tab.value }]"
        @click="filter = tab.value"
      >
        {{ tab.label }}
      </button>
    </div>

    <!-- 对战记录列表 -->
    <div class="battle-records">
      <div
        v-for="record in filteredRecords"
        :key="record.id"
        :class="['record-card', record.result]"
      >
        <div class="record-header">
          <div class="opponent-info">
            <div class="opponent-avatar">{{ record.opponentAvatar }}</div>
            <div class="opponent-details">
              <div class="opponent-name">{{ record.opponentName }}</div>
              <div class="battle-time">{{ formatTime(record.battleTime) }}</div>
            </div>
          </div>
          <div :class="['result-badge', record.result]">
            {{ record.result === 'win' ? '胜利' : record.result === 'loss' ? '失败' : '平局' }}
          </div>
        </div>

        <div class="record-details">
          <div class="detail-item">
            <span class="detail-label">模式</span>
            <span class="detail-value">{{ record.mode }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">得分</span>
            <span class="detail-value">{{ record.myScore }} - {{ record.opponentScore }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">题目</span>
            <span class="detail-value">{{ record.questionCount }}题</span>
          </div>
        </div>

        <div v-if="record.rewards" class="rewards">
          <span class="reward-item" v-for="(reward, key) in record.rewards" :key="key">
            {{ reward.icon }} +{{ reward.value }}
          </span>
        </div>

        <button class="replay-btn" @click="viewDetail(record)">
          查看详情 →
        </button>
      </div>

      <!-- 空状态 -->
      <div v-if="filteredRecords.length === 0" class="empty-state">
        <div class="empty-icon">📭</div>
        <div class="empty-text">{{ emptyText }}</div>
        <button class="action-btn" @click="$router.push('/pk/lobby')">
          开始对战
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'

const filterTabs = [
  { label: '全部', value: 'all' },
  { label: '胜利', value: 'win' },
  { label: '失败', value: 'loss' },
  { label: '平局', value: 'draw' }
]

const filter = ref('all')
const stats = ref({
  totalBattles: 0,
  wins: 0,
  losses: 0,
  winRate: 0
})

const records = ref([])

const filteredRecords = computed(() => {
  if (filter.value === 'all') return records.value
  return records.value.filter(r => r.result === filter.value)
})

const emptyText = computed(() => {
  const textMap = {
    all: '暂无对战记录',
    win: '暂无胜利记录',
    loss: '暂无失败记录',
    draw: '暂无平局记录'
  }
  return textMap[filter.value]
})

const formatTime = (time) => {
  const date = new Date(time)
  const now = new Date()
  const diff = now - date

  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  return `${Math.floor(diff / 86400000)}天前`
}

const viewDetail = (record) => {
  // 可以跳转到详情页或打开弹窗
  console.log('查看对战详情:', record.id)
}

const loadRecords = async () => {
  try {
    const token = localStorage.getItem('token')
    const response = await axios.get('/api/v1/pk/my-stats', {
      headers: { Authorization: `Bearer ${token}` }
    })

    stats.value = {
      totalBattles: response.data.totalBattles || 0,
      wins: response.data.wins || 0,
      losses: response.data.losses || 0,
      winRate: response.data.winRate || 0
    }

    // 这里可以扩展获取详细记录的接口
    records.value = response.data.recentBattles || []
  } catch (error) {
    console.error('加载对战记录失败:', error)
  }
}

onMounted(() => {
  loadRecords()
})
</script>

<style scoped>
.pk-record-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  padding: 20px;
  padding-bottom: 100px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
}

.back-btn {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: #fff;
  font-size: 20px;
  cursor: pointer;
  transition: all 0.3s;
}

.back-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: scale(1.05);
}

.header-spacer {
  width: 44px;
}

.page-title {
  font-size: 24px;
  font-weight: bold;
  color: #fff;
  margin: 0;
}

.stats-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 24px;
}

.stat-card {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.stat-card.win {
  background: linear-gradient(135deg, rgba(34, 197, 94, 0.3), rgba(34, 197, 94, 0.1));
}

.stat-card.loss {
  background: linear-gradient(135deg, rgba(239, 68, 68, 0.3), rgba(239, 68, 68, 0.1));
}

.stat-icon {
  font-size: 28px;
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #fff;
}

.stat-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
}

.filter-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
  overflow-x: auto;
  padding-bottom: 8px;
}

.filter-tab {
  padding: 10px 20px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  white-space: nowrap;
  cursor: pointer;
  transition: all 0.3s;
}

.filter-tab.active {
  background: linear-gradient(135deg, #8b5cf6, #6366f1);
  color: #fff;
}

.filter-tab:hover:not(.active) {
  background: rgba(255, 255, 255, 0.15);
}

.battle-records {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.record-card {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border-radius: 20px;
  padding: 20px;
  border: 2px solid transparent;
  transition: all 0.3s;
}

.record-card.win {
  border-color: rgba(34, 197, 94, 0.5);
  background: linear-gradient(135deg, rgba(34, 197, 94, 0.1), transparent);
}

.record-card.loss {
  border-color: rgba(239, 68, 68, 0.5);
  background: linear-gradient(135deg, rgba(239, 68, 68, 0.1), transparent);
}

.record-card.draw {
  border-color: rgba(251, 191, 36, 0.5);
  background: linear-gradient(135deg, rgba(251, 191, 36, 0.1), transparent);
}

.record-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.opponent-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.opponent-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: linear-gradient(135deg, #8b5cf6, #6366f1);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
}

.opponent-details {
  display: flex;
  flex-direction: column;
}

.opponent-name {
  font-size: 16px;
  font-weight: bold;
  color: #fff;
}

.battle-time {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
}

.result-badge {
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: bold;
}

.result-badge.win {
  background: linear-gradient(135deg, #22c55e, #16a34a);
  color: #fff;
}

.result-badge.loss {
  background: linear-gradient(135deg, #ef4444, #dc2626);
  color: #fff;
}

.result-badge.draw {
  background: linear-gradient(135deg, #fbbf24, #f59e0b);
  color: #fff;
}

.record-details {
  display: flex;
  gap: 24px;
  margin-bottom: 12px;
}

.detail-item {
  display: flex;
  flex-direction: column;
}

.detail-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
}

.detail-value {
  font-size: 14px;
  color: #fff;
  font-weight: 500;
}

.rewards {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.reward-item {
  padding: 4px 12px;
  border-radius: 12px;
  background: rgba(251, 191, 36, 0.2);
  color: #fbbf24;
  font-size: 12px;
  font-weight: bold;
}

.replay-btn {
  width: 100%;
  padding: 12px;
  border-radius: 12px;
  background: rgba(139, 92, 246, 0.2);
  border: 1px solid rgba(139, 92, 246, 0.5);
  color: #8b5cf6;
  font-size: 14px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s;
}

.replay-btn:hover {
  background: rgba(139, 92, 246, 0.3);
  transform: translateY(-2px);
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.empty-text {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.5);
  margin-bottom: 24px;
}

.action-btn {
  padding: 12px 32px;
  border-radius: 20px;
  background: linear-gradient(135deg, #8b5cf6, #6366f1);
  border: none;
  color: #fff;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s;
}

.action-btn:hover {
  transform: scale(1.05);
  box-shadow: 0 8px 24px rgba(139, 92, 246, 0.4);
}

@media (max-width: 768px) {
  .stats-cards {
    grid-template-columns: repeat(2, 1fr);
  }

  .record-details {
    flex-wrap: wrap;
    gap: 16px;
  }
}
</style>
