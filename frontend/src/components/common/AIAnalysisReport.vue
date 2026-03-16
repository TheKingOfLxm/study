<template>
  <div class="ai-analysis-report">
    <!-- Header -->
    <div class="report-header">
      <div class="ai-icon">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M15.23 2.5L21.5 8.77L8.77 21.5L2.5 15.23L15.23 2.5Z" fill="currentColor"/>
          <circle cx="6" cy="18" r="1.5" fill="white"/>
          <circle cx="9" cy="15" r="1" fill="white"/>
        </svg>
      </div>
      <div class="header-text">
        <h2>AI 智能分析报告</h2>
        <p>基于你的答题情况，AI为你生成专属学习建议</p>
      </div>
    </div>

    <!-- Score Summary -->
    <div class="score-summary">
      <div class="score-circle">
        <div class="score-value">{{ analysisData.totalScore || 0 }}</div>
        <div class="score-label">总分</div>
      </div>
      <div class="score-stats">
        <div class="stat-item">
          <div class="stat-label">正确率</div>
          <div class="stat-value">{{ (analysisData.accuracy * 100).toFixed(1) }}%</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">答对题数</div>
          <div class="stat-value">{{ analysisData.correctCount }}/{{ analysisData.totalCount }}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">用时</div>
          <div class="stat-value">{{ formatTime(analysisData.totalTime) }}</div>
        </div>
      </div>
    </div>

    <!-- Weak Points Analysis -->
    <div v-if="analysisData.weakPoints && analysisData.weakPoints.length > 0" class="analysis-section">
      <h3 class="section-title">
        <span class="title-icon">🎯</span>
        薄弱知识点
      </h3>
      <div class="weak-points-list">
        <div
          v-for="(point, index) in analysisData.weakPoints"
          :key="index"
          class="weak-point-item"
        >
          <div class="point-header">
            <span class="point-name">{{ point.topic }}</span>
            <span :class="['error-rate', getErrorRateClass(point.errorRate)]">
              错误率 {{ (point.errorRate * 100).toFixed(0) }}%
            </span>
          </div>
          <div class="point-bar">
            <div
              class="point-bar-fill"
              :style="{ width: `${point.errorRate * 100}%` }"
            ></div>
          </div>
          <div v-if="point.suggestion" class="point-suggestion">
            <span class="suggestion-icon">💡</span>
            {{ point.suggestion }}
          </div>
        </div>
      </div>
    </div>

    <!-- Error Types Analysis -->
    <div v-if="analysisData.errorTypes && analysisData.errorTypes.length > 0" class="analysis-section">
      <h3 class="section-title">
        <span class="title-icon">📊</span>
        常见错误类型
      </h3>
      <div class="error-types-grid">
        <div
          v-for="(error, index) in analysisData.errorTypes"
          :key="index"
          class="error-type-card"
        >
          <div class="error-type-icon">{{ getErrorIcon(error.type) }}</div>
          <div class="error-type-name">{{ error.name }}</div>
          <div class="error-type-count">{{ error.count }}次</div>
          <div class="error-type-tip">{{ error.tip }}</div>
        </div>
      </div>
    </div>

    <!-- AI Suggestions -->
    <div v-if="analysisData.suggestions" class="analysis-section suggestions-section">
      <h3 class="section-title">
        <span class="title-icon">🤖</span>
        AI 学习建议
      </h3>
      <div class="suggestions-content">
        <div class="suggestion-text">{{ analysisData.suggestions }}</div>
      </div>

      <!-- Recommended Practice -->
      <div v-if="analysisData.recommendedPractice && analysisData.recommendedPractice.length > 0" class="recommended-practice">
        <h4>推荐专项练习</h4>
        <div class="practice-list">
          <div
            v-for="(practice, index) in analysisData.recommendedPractice"
            :key="index"
            class="practice-item"
          >
            <div class="practice-info">
              <div class="practice-title">{{ practice.title }}</div>
              <div class="practice-meta">
                <span>{{ practice.questionCount }}题</span>
                <span>{{ practice.duration }}</span>
              </div>
            </div>
            <el-button
              type="primary"
              round
              size="small"
              @click="startPractice(practice)"
            >
              开始练习
            </el-button>
          </div>
        </div>
      </div>
    </div>

    <!-- Visualization Charts -->
    <div class="analysis-section charts-section">
      <h3 class="section-title">
        <span class="title-icon">📈</span>
        学习数据可视化
      </h3>

      <!-- Progress Bars -->
      <div class="progress-chart">
        <div class="chart-row">
          <span class="chart-label">正确率</span>
          <div class="chart-bar">
            <div
              class="chart-fill success"
              :style="{ width: `${analysisData.accuracy * 100}%` }"
            >
              <span class="chart-value">{{ (analysisData.accuracy * 100).toFixed(0) }}%</span>
            </div>
          </div>
        </div>
        <div class="chart-row">
          <span class="chart-label">完成度</span>
          <div class="chart-bar">
            <div
              class="chart-fill primary"
              :style="{ width: `${(analysisData.completedCount / analysisData.totalCount) * 100}%` }"
            >
              <span class="chart-value">{{ ((analysisData.completedCount / analysisData.totalCount) * 100).toFixed(0) }}%</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Knowledge Radar (Simplified) -->
      <div v-if="analysisData.knowledgeStats" class="knowledge-radar">
        <h4>知识点掌握度</h4>
        <div class="radar-items">
          <div
            v-for="(stat, index) in analysisData.knowledgeStats"
            :key="index"
            class="radar-item"
          >
            <div class="radar-label">{{ stat.topic }}</div>
            <div class="radar-bar">
              <div
                :class="['radar-fill', getMasteryClass(stat.mastery)]"
                :style="{ width: `${stat.mastery * 100}%` }"
              ></div>
            </div>
            <div class="radar-value">{{ (stat.mastery * 100).toFixed(0) }}%</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Action Buttons -->
    <div class="action-buttons">
      <el-button type="primary" round size="large" @click="retryMistakes">
        重做错题
      </el-button>
      <el-button type="success" round size="large" @click="continuePractice">
        继续练习
      </el-button>
      <el-button round size="large" @click="backToHome">
        返回首页
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  analysisData: {
    type: Object,
    required: true,
    default: () => ({
      totalScore: 0,
      accuracy: 0,
      correctCount: 0,
      totalCount: 0,
      totalTime: 0,
      weakPoints: [],
      errorTypes: [],
      suggestions: '',
      recommendedPractice: [],
      knowledgeStats: [],
      completedCount: 0
    })
  }
})

const emit = defineEmits(['retry', 'continue', 'practice', 'home'])

const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

const getErrorRateClass = (rate) => {
  if (rate >= 0.7) return 'high'
  if (rate >= 0.4) return 'medium'
  return 'low'
}

const getErrorIcon = (type) => {
  const icons = {
    calculation: '🔢',
    understanding: '🤔',
    careless: '😅',
    concept: '📚',
    memory: '🧠'
  }
  return icons[type] || '❌'
}

const getMasteryClass = (mastery) => {
  if (mastery >= 0.8) return 'excellent'
  if (mastery >= 0.6) return 'good'
  if (mastery >= 0.4) return 'fair'
  return 'poor'
}

const startPractice = (practice) => {
  emit('practice', practice)
}

const retryMistakes = () => {
  emit('retry')
}

const continuePractice = () => {
  emit('continue')
}

const backToHome = () => {
  emit('home')
}
</script>

<style scoped>
.ai-analysis-report {
  background: white;
  border-radius: 24px;
  padding: 40px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
}

/* Header */
.report-header {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 32px;
  padding-bottom: 24px;
  border-bottom: 2px solid #f0f0f0;
}

.ai-icon {
  width: 60px;
  height: 60px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1);
    box-shadow: 0 0 0 0 rgba(102, 126, 234, 0.7);
  }
  50% {
    transform: scale(1.05);
    box-shadow: 0 0 0 10px rgba(102, 126, 234, 0);
  }
}

.ai-icon svg {
  width: 32px;
  height: 32px;
}

.header-text h2 {
  margin: 0 0 8px 0;
  font-size: 28px;
  color: #333;
}

.header-text p {
  margin: 0;
  font-size: 16px;
  color: #666;
}

/* Score Summary */
.score-summary {
  display: flex;
  gap: 32px;
  align-items: center;
  margin-bottom: 40px;
  padding: 32px;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%);
  border-radius: 20px;
}

.score-circle {
  width: 140px;
  height: 140px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 24px rgba(102, 126, 234, 0.4);
  flex-shrink: 0;
}

.score-value {
  font-size: 48px;
  font-weight: bold;
  color: white;
}

.score-label {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.9);
}

.score-stats {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
}

.stat-item {
  text-align: center;
  padding: 20px;
  background: white;
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.stat-label {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #667eea;
}

/* Analysis Sections */
.analysis-section {
  margin-bottom: 32px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 22px;
  color: #333;
  margin: 0 0 20px 0;
}

.title-icon {
  font-size: 28px;
}

/* Weak Points */
.weak-points-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.weak-point-item {
  background: #fff9f9;
  border-left: 4px solid #f56c6c;
  border-radius: 12px;
  padding: 20px;
}

.point-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.point-name {
  font-size: 18px;
  font-weight: bold;
  color: #333;
}

.error-rate {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
}

.error-rate.high {
  background: #fee;
  color: #f56c6c;
}

.error-rate.medium {
  background: #fef0e0;
  color: #e6a23c;
}

.error-rate.low {
  background: #f0f9ff;
  color: #409eff;
}

.point-bar {
  width: 100%;
  height: 8px;
  background: #eee;
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 12px;
}

.point-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #f56c6c 0%, #ff8787 100%);
  border-radius: 4px;
  transition: width 0.5s ease;
}

.point-suggestion {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #666;
  font-size: 14px;
  line-height: 1.6;
}

.suggestion-icon {
  font-size: 18px;
}

/* Error Types */
.error-types-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
}

.error-type-card {
  background: #f5f7fa;
  border-radius: 16px;
  padding: 20px;
  text-align: center;
  transition: all 0.3s;
}

.error-type-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1);
}

.error-type-icon {
  font-size: 36px;
  margin-bottom: 12px;
}

.error-type-name {
  font-size: 16px;
  font-weight: bold;
  color: #333;
  margin-bottom: 8px;
}

.error-type-count {
  font-size: 14px;
  color: #f56c6c;
  margin-bottom: 8px;
}

.error-type-tip {
  font-size: 12px;
  color: #888;
}

/* Suggestions */
.suggestions-section {
  background: linear-gradient(135deg, #e8f4ff 0%, #d6e9ff 100%);
  border-radius: 16px;
  padding: 24px;
}

.suggestions-content {
  margin-bottom: 24px;
}

.suggestion-text {
  font-size: 16px;
  line-height: 1.8;
  color: #0c5460;
}

.recommended-practice h4 {
  margin: 0 0 16px 0;
  color: #667eea;
  font-size: 18px;
}

.practice-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.practice-item {
  background: white;
  border-radius: 12px;
  padding: 16px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.practice-info {
  flex: 1;
}

.practice-title {
  font-size: 16px;
  font-weight: bold;
  color: #333;
  margin-bottom: 4px;
}

.practice-meta {
  font-size: 14px;
  color: #888;
}

.practice-meta span {
  margin-right: 16px;
}

/* Charts */
.charts-section {
  background: #fafafa;
  border-radius: 16px;
  padding: 24px;
}

.progress-chart {
  margin-bottom: 32px;
}

.chart-row {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}

.chart-label {
  width: 80px;
  font-size: 14px;
  color: #666;
  font-weight: 500;
}

.chart-bar {
  flex: 1;
  height: 24px;
  background: #e0e0e0;
  border-radius: 12px;
  overflow: hidden;
  position: relative;
}

.chart-fill {
  height: 100%;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 8px;
  transition: width 0.5s ease;
  position: relative;
}

.chart-fill.success {
  background: linear-gradient(90deg, #67c23a 0%, #85ce61 100%);
}

.chart-fill.primary {
  background: linear-gradient(90deg, #409eff 0%, #66b1ff 100%);
}

.chart-value {
  font-size: 12px;
  font-weight: bold;
  color: white;
}

/* Knowledge Radar */
.knowledge-radar h4 {
  margin: 0 0 20px 0;
  color: #333;
  font-size: 18px;
}

.radar-items {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.radar-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.radar-label {
  width: 100px;
  font-size: 14px;
  color: #666;
}

.radar-bar {
  flex: 1;
  height: 12px;
  background: #e0e0e0;
  border-radius: 6px;
  overflow: hidden;
}

.radar-fill {
  height: 100%;
  border-radius: 6px;
  transition: width 0.5s ease;
}

.radar-fill.excellent {
  background: #67c23a;
}

.radar-fill.good {
  background: #409eff;
}

.radar-fill.fair {
  background: #e6a23c;
}

.radar-fill.poor {
  background: #f56c6c;
}

.radar-value {
  width: 50px;
  text-align: right;
  font-size: 14px;
  font-weight: bold;
  color: #333;
}

/* Action Buttons */
.action-buttons {
  display: flex;
  gap: 16px;
  justify-content: center;
  margin-top: 40px;
  padding-top: 32px;
  border-top: 2px solid #f0f0f0;
}

@media (max-width: 768px) {
  .score-summary {
    flex-direction: column;
  }

  .score-stats {
    grid-template-columns: 1fr;
  }

  .error-types-grid {
    grid-template-columns: 1fr;
  }

  .action-buttons {
    flex-direction: column;
  }

  .action-buttons button {
    width: 100%;
  }
}
</style>
