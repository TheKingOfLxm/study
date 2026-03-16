<template>
  <div class="profile-home">
    <header class="profile-header">
      <div class="header-bg"></div>
      <div class="header-content">
        <el-avatar :size="100" :src="userInfo.avatar">
          {{ userInfo.nickname?.charAt(0) || '?' }}
        </el-avatar>
        <h1 class="user-name">{{ userInfo.nickname || userInfo.username }}</h1>
        <p class="user-level">Lv.{{ userInfo.level }} · {{ userInfo.current_title || '学习萌新' }}</p>
        <div class="user-grade" v-if="userInfo.grade">{{ userInfo.grade }}年级</div>
      </div>
    </header>

    <main class="profile-content" v-loading="loading">
      <!-- 数据概览 -->
      <section class="stats-section">
        <div class="stat-card">
          <div class="stat-value">{{ userInfo.total_points || 0 }}</div>
          <div class="stat-label">总积分</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ userInfo.exp || 0 }}</div>
          <div class="stat-label">经验值</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ studyStats.totalRecords || 0 }}</div>
          <div class="stat-label">答题数</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ studyStats.accuracy || 0 }}%</div>
          <div class="stat-label">正确率</div>
        </div>
      </section>

      <!-- 经验进度 -->
      <section class="exp-section">
        <div class="exp-header">
          <span>经验进度</span>
          <span class="exp-text">{{ userInfo.exp || 0 }} / {{ nextLevelExp }}</span>
        </div>
        <el-progress
          :percentage="expPercentage"
          :stroke-width="16"
          :show-text="false"
          color="#667eea"
        />
      </section>

      <!-- 宠物信息 -->
      <section class="pet-section" v-if="petInfo">
        <h2 class="section-title">🐉 我的宠物</h2>
        <div class="pet-card">
          <div class="pet-emoji">{{ petEmoji }}</div>
          <div class="pet-info">
            <div class="pet-name">{{ petInfo.name }}</div>
            <div class="pet-stats">
              <span>阶段 {{ petInfo.stage }}</span>
              <span>饥饿度 {{ petInfo.hunger }}%</span>
              <span>快乐度 {{ petInfo.happiness }}%</span>
            </div>
          </div>
        </div>
      </section>

      <!-- 最近学习记录 -->
      <section class="records-section">
        <h2 class="section-title">📊 最近学习记录</h2>
        <div v-if="recentRecords.length > 0" class="records-list">
          <div v-for="record in recentRecords" :key="record.id" class="record-item">
            <div class="record-subject">{{ getSubjectName(record.subject) }}</div>
            <div class="record-info">
              <span>{{ record.type }}</span>
              <span>得分 {{ record.score }}</span>
            </div>
            <div class="record-time">{{ formatDate(record.created_at) }}</div>
          </div>
        </div>
        <el-empty v-else description="还没有学习记录，快去学习吧" />
      </section>

      <!-- 设置 -->
      <section class="settings-section">
        <h2 class="section-title">⚙️ 设置</h2>
        <div class="settings-list">
          <div class="setting-item" @click="showEditNickname = true">
            <span>修改昵称</span>
            <span class="setting-value">{{ userInfo.nickname }} ›</span>
          </div>
          <div class="setting-item" @click="showEditGrade = true">
            <span>修改年级</span>
            <span class="setting-value">{{ userInfo.grade || '未设置' }}年级 ›</span>
          </div>
          <div class="setting-item logout" @click="handleLogout">
            <span>退出登录</span>
          </div>
        </div>
      </section>
    </main>

    <!-- 修改昵称弹窗 -->
    <el-dialog v-model="showEditNickname" title="修改昵称" width="400px">
      <el-input v-model="newNickname" placeholder="请输入新昵称" maxlength="20" />
      <template #footer>
        <el-button @click="showEditNickname = false">取消</el-button>
        <el-button type="primary" @click="updateNickname">保存</el-button>
      </template>
    </el-dialog>

    <!-- 修改年级弹窗 -->
    <el-dialog v-model="showEditGrade" title="修改年级" width="400px">
      <el-select v-model="newGrade" placeholder="选择年级" style="width: 100%">
        <el-option v-for="g in 6" :key="g" :label="`${g}年级`" :value="g" />
      </el-select>
      <template #footer>
        <el-button @click="showEditGrade = false">取消</el-button>
        <el-button type="primary" @click="updateGrade">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import request from '../../api/request'

const router = useRouter()
const loading = ref(false)

const userInfo = ref({})
const petInfo = ref(null)
const studyStats = ref({})
const recentRecords = ref([])

const showEditNickname = ref(false)
const showEditGrade = ref(false)
const newNickname = ref('')
const newGrade = ref(4)

const petEmoji = computed(() => {
  const emojis = { 1: '🥚', 2: '🐲', 3: '🔥', 4: '🐉', 5: '👑', 6: '🌟' }
  return emojis[petInfo.value?.stage] || '🥚'
})

const nextLevelExp = computed(() => userInfo.value.level ? userInfo.value.level * 100 : 100)
const expPercentage = computed(() => {
  const exp = userInfo.value.exp || 0
  return Math.min(Math.round((exp % 100) / 100 * 100), 100)
})

const getSubjectName = (s) => ({ math: '数学', chinese: '语文', english: '英语' }[s] || s)
const formatDate = (d) => d ? new Date(d).toLocaleDateString('zh-CN') : ''

const loadProfile = async () => {
  loading.value = true
  try {
    const res = await request.get('/user/profile')
    userInfo.value = res.user || res
    petInfo.value = res.pet || res.user?.pet || null
    newNickname.value = userInfo.value.nickname || ''
    newGrade.value = userInfo.value.grade || 4
  } catch (error) {
    console.error('加载个人信息失败:', error)
  }

  try {
    const statsRes = await request.get('/user/study-stats')
    studyStats.value = statsRes
  } catch (e) { /* ignore */ }

  try {
    const recordsRes = await request.get('/user/recent-records')
    recentRecords.value = recordsRes.records || []
  } catch (e) { /* ignore */ }

  loading.value = false
}

const updateNickname = async () => {
  if (!newNickname.value.trim()) return ElMessage.warning('昵称不能为空')
  try {
    await request.put('/user/profile', { nickname: newNickname.value })
    userInfo.value.nickname = newNickname.value
    showEditNickname.value = false
    ElMessage.success('昵称已更新')
  } catch (e) { ElMessage.error('更新失败') }
}

const updateGrade = async () => {
  try {
    await request.put('/user/profile', { grade: newGrade.value })
    userInfo.value.grade = newGrade.value
    showEditGrade.value = false
    ElMessage.success('年级已更新')
  } catch (e) { ElMessage.error('更新失败') }
}

const handleLogout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  router.push('/login')
  ElMessage.success('已退出登录')
}

onMounted(() => { loadProfile() })
</script>

<style scoped>
.profile-home {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding-bottom: 40px;
}

.profile-header {
  position: relative;
  padding: 60px 20px 40px;
  text-align: center;
  color: white;
}

.header-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 200px;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.3) 0%, rgba(118, 75, 162, 0.3) 100%);
  backdrop-filter: blur(10px);
}

.header-content {
  position: relative;
  z-index: 1;
}

.user-name {
  font-size: 28px;
  margin: 16px 0 8px;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
}

.user-level {
  font-size: 16px;
  opacity: 0.9;
  margin: 0 0 8px;
}

.user-grade {
  display: inline-block;
  background: rgba(255, 255, 255, 0.2);
  padding: 4px 16px;
  border-radius: 20px;
  font-size: 14px;
}

.profile-content {
  max-width: 800px;
  margin: -20px auto 0;
  padding: 0 20px;
}

.stats-section {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.stat-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  text-align: center;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.stat-value {
  font-size: 32px;
  font-weight: bold;
  color: #667eea;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 14px;
  color: #666;
}

.exp-section {
  background: white;
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 24px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.exp-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
  font-size: 16px;
  color: #333;
}

.exp-text {
  color: #667eea;
  font-weight: bold;
}

.pet-section,
.records-section,
.settings-section {
  background: white;
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 24px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.section-title {
  font-size: 20px;
  color: #333;
  margin: 0 0 20px 0;
}

.pet-card {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 20px;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  border-radius: 12px;
}

.pet-emoji {
  font-size: 64px;
}

.pet-info {
  flex: 1;
}

.pet-name {
  font-size: 24px;
  font-weight: bold;
  color: #333;
  margin-bottom: 8px;
}

.pet-stats {
  display: flex;
  gap: 16px;
  font-size: 14px;
  color: #666;
}

.records-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.record-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background: #f5f7fa;
  border-radius: 12px;
  transition: all 0.3s;
}

.record-item:hover {
  background: #e9ecef;
  transform: translateX(4px);
}

.record-subject {
  font-weight: bold;
  color: #667eea;
  min-width: 60px;
}

.record-info {
  flex: 1;
  display: flex;
  gap: 12px;
  font-size: 14px;
  color: #666;
}

.record-time {
  font-size: 12px;
  color: #999;
}

.settings-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
  background: #e0e0e0;
  border-radius: 12px;
  overflow: hidden;
}

.setting-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background: white;
  cursor: pointer;
  transition: all 0.3s;
}

.setting-item:hover {
  background: #f5f7fa;
}

.setting-item.logout {
  color: #f56c6c;
}

.setting-value {
  color: #999;
  font-size: 14px;
}

@media (max-width: 768px) {
  .stats-section {
    grid-template-columns: repeat(2, 1fr);
  }

  .stat-value {
    font-size: 24px;
  }

  .pet-card {
    flex-direction: column;
    text-align: center;
  }
}
</style>
