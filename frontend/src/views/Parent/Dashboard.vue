<template>
  <div class="parent-dashboard">
    <!-- 顶部导航 -->
    <header class="dashboard-header">
      <div class="header-content">
        <div class="student-info">
          <el-avatar :size="50" :src="studentData.avatar">
            {{ studentData.name?.charAt(0) }}
          </el-avatar>
          <div class="info-text">
            <h1>{{ studentData.name }}的学习空间</h1>
            <p class="grade-info">{{ studentData.grade }} · {{ studentData.school }}</p>
          </div>
        </div>
        <div class="header-actions">
          <el-button type="primary" @click="showSettings = true">
            <el-icon><Setting /></el-icon>
            设置
          </el-button>
        </div>
      </div>
    </header>

    <main class="dashboard-content">
      <!-- 今日学习概览 -->
      <section class="overview-section">
        <h2 class="section-title">
          <el-icon><DataAnalysis /></el-icon>
          今日学习概览
        </h2>
        <div class="stats-grid">
          <div class="stat-card" v-for="stat in todayStats" :key="stat.key">
            <div class="stat-icon" :style="{ background: stat.color }">
              <el-icon :size="24">
                <component :is="stat.icon" v-if="typeof stat.icon === 'object'" />
                <span v-else>{{ stat.icon }}</span>
              </el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ stat.value }}</div>
              <div class="stat-label">{{ stat.label }}</div>
              <div class="stat-trend" v-if="stat.trend" :class="stat.trendClass">
                <el-icon>
                  <component :is="stat.trendIcon" v-if="typeof stat.trendIcon === 'object'" />
                  <span v-else>📈</span>
                </el-icon>
                {{ stat.trend }}
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 图表区域 -->
      <div class="charts-row">
        <!-- 本周学习趋势 -->
        <section class="chart-section">
          <div class="chart-header">
            <h3>本周学习趋势</h3>
            <el-radio-group v-model="trendChartType" size="small">
              <el-radio-button value="line">折线图</el-radio-button>
              <el-radio-button value="bar">柱状图</el-radio-button>
            </el-radio-group>
          </div>
          <div class="chart-container" ref="trendChartRef"></div>
        </section>

        <!-- 薄弱知识点 -->
        <section class="chart-section">
          <div class="chart-header">
            <h3>薄弱知识点分析</h3>
            <el-select v-model="selectedSubject" size="small" style="width: 120px">
              <el-option label="全部" value="all" />
              <el-option label="数学" value="math" />
              <el-option label="语文" value="chinese" />
              <el-option label="英语" value="english" />
            </el-select>
          </div>
          <div class="chart-container" ref="radarChartRef"></div>
        </section>
      </div>

      <!-- 底部区域 -->
      <div class="bottom-row">
        <!-- 今日学习记录 -->
        <section class="timeline-section">
          <div class="section-header">
            <h3>
              <el-icon><Clock /></el-icon>
              今日学习记录
            </h3>
            <el-button text type="primary" @click="viewAllRecords">查看全部 →</el-button>
          </div>
          <div class="timeline-container">
            <el-timeline>
              <el-timeline-item
                v-for="record in todayRecords"
                :key="record.id"
                :timestamp="record.time"
                :color="record.color"
              >
                <div class="timeline-item">
                  <div class="item-header">
                    <span class="item-title">{{ record.title }}</span>
                    <el-tag :type="record.type" size="small">{{ record.status }}</el-tag>
                  </div>
                  <div class="item-detail">{{ record.detail }}</div>
                </div>
              </el-timeline-item>
            </el-timeline>
          </div>
        </section>

        <!-- AI 学习建议 -->
        <section class="ai-suggestions-section">
          <div class="section-header">
            <h3>
              <el-icon><MagicStick /></el-icon>
              AI 学习建议
            </h3>
            <el-button circle size="small" @click="refreshSuggestions">
              <el-icon><Refresh /></el-icon>
            </el-button>
          </div>
          <div class="suggestions-list">
            <div
              class="suggestion-card"
              v-for="(suggestion, index) in aiSuggestions"
              :key="index"
              :style="{ borderColor: suggestion.color }"
            >
              <div class="suggestion-icon" :style="{ background: suggestion.color }">
                <el-icon>
                  <component :is="suggestion.iconComponent" v-if="typeof suggestion.iconComponent === 'object'" />
                  <span v-else>💡</span>
                </el-icon>
              </div>
              <div class="suggestion-content">
                <h4>{{ suggestion.title }}</h4>
                <p>{{ suggestion.content }}</p>
                <el-button
                  text
                  type="primary"
                  size="small"
                  @click="handleSuggestion(suggestion)"
                >
                  查看详情 →
                </el-button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>

    <!-- 设置对话框 -->
    <el-dialog v-model="showSettings" title="看板设置" width="600px">
      <el-form :model="settings" label-width="120px">
        <el-form-item label="显示设置">
          <el-checkbox-group v-model="settings.visibleStats">
            <el-checkbox label="studyTime">学习时长</el-checkbox>
            <el-checkbox label="questionCount">答题数量</el-checkbox>
            <el-checkbox label="accuracy">正确率</el-checkbox>
            <el-checkbox label="progress">进步幅度</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item label="数据刷新">
          <el-select v-model="settings.refreshInterval">
            <el-option label="自动刷新" :value="0" />
            <el-option label="每5分钟" :value="5" />
            <el-option label="每15分钟" :value="15" />
            <el-option label="每30分钟" :value="30" />
          </el-select>
        </el-form-item>
        <el-form-item label="通知设置">
          <el-checkbox v-model="settings.enableNotifications">启用学习提醒</el-checkbox>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showSettings = false">取消</el-button>
        <el-button type="primary" @click="saveSettings">保存设置</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import {
  Setting, DataAnalysis, Clock, MagicStick, Refresh,
  Timer, DocumentChecked, TrendCharts, Top, Warning, Star
} from '@element-plus/icons-vue'
import request from '../../api/request'

// 响应式数据
const studentData = ref({
  name: '',
  grade: '',
  school: '',
  avatar: ''
})

// 图标组件映射
const iconComponents = {
  Timer,
  DocumentChecked,
  DataAnalysis,
  Top,
  TrendCharts
}

const todayStats = ref([
  {
    key: 'studyTime',
    label: '今日学习时长',
    value: '0分钟',
    icon: Timer,
    color: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    trend: '',
    trendIcon: TrendCharts,
    trendClass: 'trend-stable'
  },
  {
    key: 'questionCount',
    label: '完成题目',
    value: '0题',
    icon: DocumentChecked,
    color: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    trend: '',
    trendIcon: Top,
    trendClass: 'trend-stable'
  },
  {
    key: 'accuracy',
    label: '正确率',
    value: '0%',
    icon: DataAnalysis,
    color: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    trend: '',
    trendIcon: TrendCharts,
    trendClass: 'trend-stable'
  },
  {
    key: 'progress',
    label: '本周进步',
    value: '--',
    icon: Top,
    color: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    trend: '',
    trendIcon: TrendCharts,
    trendClass: 'trend-stable'
  }
])

const trendChartType = ref('line')
const selectedSubject = ref('all')
const showSettings = ref(false)

const settings = ref({
  visibleStats: ['studyTime', 'questionCount', 'accuracy', 'progress'],
  refreshInterval: 0,
  enableNotifications: true
})

const todayRecords = ref([])

const aiSuggestions = ref([])

// 图表相关
const trendChartRef = ref(null)
const radarChartRef = ref(null)
let trendChart = null
let radarChart = null

// 初始化趋势图
const initTrendChart = () => {
  if (!trendChartRef.value) return

  try {
    // 动态导入echarts
    import('echarts').then(echartsModule => {
      const echarts = echartsModule.default || echartsModule
      trendChart = echarts.init(trendChartRef.value)

      const option = {
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          containLabel: true
        },
        tooltip: {
          trigger: 'axis'
        },
        xAxis: {
          type: 'category',
          data: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
          axisLine: {
            lineStyle: {
              color: '#e0e0e0'
            }
          }
        },
        yAxis: {
          type: 'value',
          axisLine: {
            lineStyle: {
              color: '#e0e0e0'
            }
          }
        },
        series: [{
          data: [30, 45, 35, 50, 40, 60, 45],
          type: trendChartType.value,
          smooth: true,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#667eea' },
              { offset: 1, color: '#764ba2' }
            ])
          },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(102, 126, 234, 0.3)' },
              { offset: 1, color: 'rgba(118, 75, 162, 0.1)' }
            ])
          }
        }]
      }

      trendChart.setOption(option)
    }).catch(() => {
      console.warn('ECharts not available, trend chart disabled')
      trendChartRef.value.innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #999;">图表加载失败</div>'
    })
  } catch (error) {
    console.warn('Failed to initialize trend chart:', error)
  }
}

// 初始化雷达图
const initRadarChart = () => {
  if (!radarChartRef.value) return

  try {
    // 动态导入echarts
    import('echarts').then(echartsModule => {
      const echarts = echartsModule.default || echartsModule
      radarChart = echarts.init(radarChartRef.value)

      const option = {
        tooltip: {},
        radar: {
          indicator: [
            { name: '计算能力', max: 100 },
            { name: '逻辑思维', max: 100 },
            { name: '空间想象', max: 100 },
            { name: '数据分析', max: 100 },
            { name: '问题解决', max: 100 }
          ],
          radius: '65%',
          axisName: {
            color: '#666'
          }
        },
        series: [{
          type: 'radar',
          data: [{
            value: [85, 70, 60, 75, 80],
            name: '能力分析',
            areaStyle: {
              color: 'rgba(102, 126, 234, 0.3)'
            },
            lineStyle: {
              color: '#667eea'
            },
            itemStyle: {
              color: '#667eea'
            }
          }]
        }]
      }

      radarChart.setOption(option)
    }).catch(() => {
      console.warn('ECharts not available, radar chart disabled')
      radarChartRef.value.innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #999;">图表加载失败</div>'
    })
  } catch (error) {
    console.warn('Failed to initialize radar chart:', error)
  }
}

// 刷新建议
const refreshSuggestions = async () => {
  try {
    const res = await request.get('/parent/ai-suggestions', {
      params: { subject: selectedSubject.value }
    })
    aiSuggestions.value = res.suggestions
    ElMessage.success('建议已更新')
  } catch (error) {
    ElMessage.error('更新失败')
  }
}

// 处理建议点击
const handleSuggestion = (suggestion) => {
  ElMessage.info(`正在打开${suggestion.title}的详细分析...`)
}

// 查看全部记录
const viewAllRecords = () => {
  ElMessage.info('跳转到学习记录页面...')
}

// 保存设置
const saveSettings = () => {
  localStorage.setItem('dashboard-settings', JSON.stringify(settings.value))
  showSettings.value = false
  ElMessage.success('设置已保存')
}

// 监听图表类型变化
watch(trendChartType, () => {
  initTrendChart()
})

// 生命周期
onMounted(async () => {
  // 加载设置
  const savedSettings = localStorage.getItem('dashboard-settings')
  if (savedSettings) {
    settings.value = JSON.parse(savedSettings)
  }

  // 初始化图表
  setTimeout(() => {
    initTrendChart()
    initRadarChart()
  }, 100)

  // 监听窗口大小变化
  window.addEventListener('resize', () => {
    trendChart?.resize()
    radarChart?.resize()
  })

  // 加载真实数据
  try {
    const res = await request.get('/parent/dashboard')
    studentData.value = res.student
    todayStats.value = res.stats
    todayRecords.value = res.records
    aiSuggestions.value = res.suggestions
  } catch (error) {
    console.error('Failed to load dashboard data:', error)
  }

  // 设置自动刷新
  if (settings.value.refreshInterval > 0) {
    setInterval(refreshSuggestions, settings.value.refreshInterval * 60 * 1000)
  }
})

onUnmounted(() => {
  trendChart?.dispose()
  radarChart?.dispose()
})
</script>

<style scoped>
.parent-dashboard {
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  padding-bottom: 40px;
}

.dashboard-header {
  background: white;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  position: sticky;
  top: 0;
  z-index: 100;
}

.header-content {
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.student-info {
  display: flex;
  align-items: center;
  gap: 16px;
}

.info-text h1 {
  font-size: 24px;
  color: #333;
  margin: 0 0 4px 0;
}

.grade-info {
  font-size: 14px;
  color: #999;
  margin: 0;
}

.dashboard-content {
  max-width: 1400px;
  margin: 0 auto;
  padding: 24px;
}

.section-title {
  font-size: 20px;
  color: #333;
  margin: 0 0 20px 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 统计卡片 */
.overview-section {
  margin-bottom: 24px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
}

.stat-card {
  background: white;
  border-radius: 16px;
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  transition: all 0.3s ease;
  animation: slideUp 0.5s ease backwards;
}

.stat-card:nth-child(1) { animation-delay: 0.1s; }
.stat-card:nth-child(2) { animation-delay: 0.2s; }
.stat-card:nth-child(3) { animation-delay: 0.3s; }
.stat-card:nth-child(4) { animation-delay: 0.4s; }

.stat-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.12);
}

.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #333;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 14px;
  color: #666;
  margin-bottom: 4px;
}

.stat-trend {
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.trend-up {
  color: #67c23a;
}

.trend-stable {
  color: #909399;
}

/* 图表区域 */
.charts-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  margin-bottom: 24px;
}

.chart-section {
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.chart-header h3 {
  font-size: 18px;
  color: #333;
  margin: 0;
}

.chart-container {
  width: 100%;
  height: 300px;
}

/* 底部区域 */
.bottom-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}

.timeline-section,
.ai-suggestions-section {
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.section-header h3 {
  font-size: 18px;
  color: #333;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 时间轴 */
.timeline-container {
  max-height: 400px;
  overflow-y: auto;
}

.timeline-item {
  padding: 12px;
}

.item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.item-title {
  font-weight: 600;
  color: #333;
}

.item-detail {
  font-size: 14px;
  color: #666;
}

/* AI建议 */
.suggestions-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-height: 400px;
  overflow-y: auto;
}

.suggestion-card {
  border: 2px solid #f0f0f0;
  border-radius: 12px;
  padding: 16px;
  display: flex;
  gap: 12px;
  transition: all 0.3s ease;
  cursor: pointer;
}

.suggestion-card:hover {
  border-color: #667eea;
  transform: translateX(4px);
}

.suggestion-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
}

.suggestion-content h4 {
  font-size: 16px;
  color: #333;
  margin: 0 0 8px 0;
}

.suggestion-content p {
  font-size: 14px;
  color: #666;
  margin: 0 0 12px 0;
  line-height: 1.5;
}

/* 动画 */
@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .charts-row,
  .bottom-row {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .header-content {
    flex-direction: column;
    gap: 16px;
    align-items: flex-start;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }

  .stat-value {
    font-size: 24px;
  }

  .chart-container {
    height: 250px;
  }
}
</style>