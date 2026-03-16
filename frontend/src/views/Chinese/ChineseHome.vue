<template>
  <div class="chinese-home">
    <!-- 头部横幅 -->
    <div class="header-banner">
      <div class="banner-content">
        <h1 class="page-title">语文学习</h1>
        <p class="subtitle">古诗欣赏 | 成语积累 | 国学启蒙</p>
      </div>
    </div>

    <!-- 学习模式选择 -->
    <div class="mode-selector">
      <div
        :class="['mode-card', currentMode === 'poems' ? 'active' : '']"
        @click="switchMode('poems')"
      >
        <div class="mode-icon">📜</div>
        <div class="mode-name">古诗学习</div>
        <div class="mode-desc">背诵经典古诗</div>
      </div>
      <div
        :class="['mode-card', currentMode === 'idioms' ? 'active' : '']"
        @click="switchMode('idioms')"
      >
        <div class="mode-icon">📖</div>
        <div class="mode-name">成语卡片</div>
        <div class="mode-desc">积累常用成语</div>
      </div>
    </div>

    <!-- 古诗学习模式 -->
    <transition name="fade" mode="out-in">
      <div v-if="currentMode === 'poems'" key="poems" class="content-section">
        <!-- 难度选择 -->
        <div class="difficulty-filter">
          <el-radio-group v-model="poemDifficulty" @change="loadPoems" size="large">
            <el-radio-button :label="0">全部</el-radio-button>
            <el-radio-button :label="1">入门</el-radio-button>
            <el-radio-button :label="2">进阶</el-radio-button>
            <el-radio-button :label="3">挑战</el-radio-button>
          </el-radio-group>
        </div>

        <!-- 古诗卡片网格 -->
        <div v-loading="loading" class="poems-grid">
          <div
            v-for="poem in poems"
            :key="poem.id"
            class="poem-card"
            @click="openPoemDetail(poem)"
          >
            <div class="poem-header">
              <h3 class="poem-title">{{ poem.title }}</h3>
              <span :class="['difficulty-badge', `diff-${poem.difficulty}`]">
                {{ getDifficultyText(poem.difficulty) }}
              </span>
            </div>
            <p class="poem-author">{{ poem.dynasty }} · {{ poem.author }}</p>
            <div class="poem-preview">{{ poem.content.substring(0, 20) }}...</div>
            <div class="poem-actions">
              <el-button type="primary" round size="small">开始学习</el-button>
            </div>
          </div>
        </div>

        <!-- 分页 -->
        <div v-if="poemTotal > poemPageSize" class="pagination-wrapper">
          <el-pagination
            v-model:current-page="poemPage"
            :page-size="poemPageSize"
            :total="poemTotal"
            layout="prev, pager, next"
            @current-change="loadPoems"
          />
        </div>
      </div>
    </transition>

    <!-- 成语学习模式 -->
    <transition name="fade" mode="out-in">
      <div v-if="currentMode === 'idioms'" key="idioms" class="content-section">
        <!-- AI Loading for Fill-in Quiz -->
        <div v-if="aiLoading" class="ai-loading-wrapper">
          <AILoading state="generating" :show-progress="false" />
        </div>

        <!-- AI Question Card -->
        <div v-else-if="showAIQuestion && aiQuestionData" class="ai-question-wrapper">
          <div class="ai-fill-badge">
            <span class="badge-icon">✨</span>
            <span>AI 智能填空</span>
          </div>
          <AIQuestionCard
            :question="aiQuestionData"
            @submit="handleAISubmit"
            @next="handleNextAIQuestion"
          />
        </div>

        <div v-else v-loading="loading" class="idioms-container">
          <div class="idiom-stats">
            <div class="stat-item">
              <div class="stat-value">{{ idioms.length }}</div>
              <div class="stat-label">成语总数</div>
            </div>
            <el-button type="primary" round @click="startIdiomQuiz">
              开始测试
            </el-button>
          </div>

          <div class="idioms-grid">
            <div
              v-for="(idiom, index) in idioms"
              :key="idiom.id"
              :class="['idiom-card']"
              @click="showIdiomDetail(idiom)"
            >
              <div class="idiom-text">{{ idiom.text }}</div>
              <div class="idiom-pinyin">{{ idiom.pinyin }}</div>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- 古诗详情弹窗 -->
    <el-dialog
      v-model="poemDialogVisible"
      title=""
      width="90%"
      :class="['poem-dialog']"
      destroy-on-close
    >
      <div v-if="selectedPoem" class="poem-detail">
        <div class="detail-header">
          <h2 class="detail-title">{{ selectedPoem.title }}</h2>
          <span class="detail-author">{{ selectedPoem.dynasty }} · {{ selectedPoem.author }}</span>
        </div>

        <div class="poem-content-display">
          <div class="content-text">{{ selectedPoem.content }}</div>
        </div>

        <div class="poem-translation">
          <h4>译文</h4>
          <p>{{ selectedPoem.translation }}</p>
        </div>

        <!-- 测试区 -->
        <div v-if="quizMode" class="quiz-section">
          <h4>背诵测试</h4>
          <el-form label-position="top">
            <el-form-item label="诗名">
              <el-input v-model="quizAnswers.title" placeholder="请输入诗名" />
            </el-form-item>
            <el-form-item label="作者">
              <el-input v-model="quizAnswers.author" placeholder="请输入作者" />
            </el-form-item>
            <el-form-item label="默写古诗">
              <el-input
                v-model="quizAnswers.content"
                type="textarea"
                :rows="4"
                placeholder="请默写古诗内容"
              />
            </el-form-item>
          </el-form>
        </div>

        <div class="detail-actions">
          <el-button v-if="!quizMode" type="primary" size="large" round @click="startQuiz">
            开始测试
          </el-button>
          <template v-else>
            <el-button size="large" round @click="quizMode = false">取消</el-button>
            <el-button type="primary" size="large" round @click="submitPoemQuiz">提交答案</el-button>
          </template>
        </div>
      </div>
    </el-dialog>

    <!-- 成语详情弹窗 -->
    <el-dialog
      v-model="idiomDialogVisible"
      title=""
      width="80%"
      :class="['idiom-dialog']"
    >
      <div v-if="selectedIdiom" class="idiom-detail">
        <h2 class="idiom-title">{{ selectedIdiom.text }}</h2>
        <p class="idiom-pinyin-large">{{ selectedIdiom.pinyin }}</p>
        <div class="idiom-explanation">
          <h4>解释</h4>
          <p>{{ selectedIdiom.explanation }}</p>
        </div>
        <div class="idiom-example">
          <h4>例句</h4>
          <p>{{ selectedIdiom.example }}</p>
        </div>
      </div>
    </el-dialog>

    <!-- 测试结果弹窗 -->
    <el-dialog v-model="resultDialogVisible" title="" width="60%" class="result-dialog">
      <div class="result-content">
        <div class="result-score-circle">
          <div class="score-value">{{ quizResult?.score || 0 }}</div>
          <div class="score-label">分</div>
        </div>
        <p class="result-message">{{ getResultMessage() }}</p>
        <div class="result-rewards">
          <div class="reward-item">
            <span class="reward-icon">⭐</span>
            <span>+{{ quizResult?.expGained || 0 }} 经验</span>
          </div>
          <div v-if="quizResult?.treasureDrop" class="reward-item treasure">
            <span class="reward-icon">🎁</span>
            <span>获得宝箱！</span>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button type="primary" size="large" round @click="resultDialogVisible = false">
          太棒了！
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import api from '@/utils/api'
import AILoading from '@/components/common/AILoading.vue'
import AIQuestionCard from '@/components/common/AIQuestionCard.vue'

const currentMode = ref('poems')
const loading = ref(false)
const aiLoading = ref(false)

// 古诗相关
const poems = ref([])
const poemPage = ref(1)
const poemPageSize = ref(12)
const poemTotal = ref(0)
const poemDifficulty = ref(0)
const poemDialogVisible = ref(false)
const selectedPoem = ref(null)
const quizMode = ref(false)
const quizAnswers = ref({ title: '', author: '', content: '' })
const showAIQuestion = ref(false)
const aiQuestionData = ref(null)

// 成语相关
const idioms = ref([])
const idiomDialogVisible = ref(false)
const selectedIdiom = ref(null)

// 测试结果
const resultDialogVisible = ref(false)
const quizResult = ref(null)

const switchMode = (mode) => {
  currentMode.value = mode
}

const getDifficultyText = (level) => {
  const map = { 1: '入门', 2: '进阶', 3: '挑战' }
  return map[level] || '入门'
}

const loadPoems = async () => {
  loading.value = true
  try {
    const params = { page: poemPage.value, limit: poemPageSize.value }
    if (poemDifficulty.value) params.difficulty = poemDifficulty.value

    const res = await api.get('/chinese/poems', { params })
    poems.value = res.data.poems
    poemTotal.value = res.data.total
  } catch (error) {
    ElMessage.error('加载古诗失败')
  } finally {
    loading.value = false
  }
}

const loadIdioms = async () => {
  loading.value = true
  try {
    const res = await api.get('/chinese/idioms', { params: { limit: 50 } })
    idioms.value = res.data.idioms
  } catch (error) {
    ElMessage.error('加载成语失败')
  } finally {
    loading.value = false
  }
}

const openPoemDetail = (poem) => {
  selectedPoem.value = poem
  quizMode.value = false
  quizAnswers.value = { title: '', author: '', content: '' }
  poemDialogVisible.value = true
}

const showIdiomDetail = (idiom) => {
  selectedIdiom.value = idiom
  idiomDialogVisible.value = true
}

const startQuiz = () => {
  quizMode.value = true
}

const submitPoemQuiz = async () => {
  try {
    const res = await api.post(`/chinese/poems/${selectedPoem.value.id}/quiz`, {
      answers: quizAnswers.value
    })
    quizResult.value = res.data
    resultDialogVisible.value = true
    poemDialogVisible.value = false
    quizMode.value = false
  } catch (error) {
    ElMessage.error('提交测试失败')
  }
}

const startIdiomQuiz = async () => {
  aiLoading.value = true

  try {
    const res = await api.post('/ai/generate-question', {
      subject: 'chinese',
      type: 'idiom-fill',
      grade: 4,
      difficulty: 2,
      count: 1
    })

    setTimeout(() => {
      aiLoading.value = false
      aiQuestionData.value = res.data.questions?.[0]
      showAIQuestion.value = true
    }, 1500)
  } catch (error) {
    aiLoading.value = false
    ElMessage.error('生成题目失败')
  }
}

const handleAISubmit = (result) => {
  ElMessage.success('答案已提交！')
  // Handle answer submission
}

const handleNextAIQuestion = async () => {
  // Generate next AI question
  await startIdiomQuiz()
}

const getResultMessage = () => {
  if (!quizResult.value) return ''
  const { score } = quizResult.value
  if (score === 100) return '太棒了！满分！🎉'
  if (score >= 80) return '很棒！继续加油！'
  if (score >= 60) return '不错，再接再厉！'
  return '再试一次吧！💪'
}

onMounted(() => {
  loadPoems()
  loadIdioms()
})
</script>

<style scoped>
.chinese-home {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.header-banner {
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(10px);
  padding: 40px 20px;
  text-align: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
}

.page-title {
  font-size: 42px;
  color: white;
  margin: 0 0 10px 0;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
}

.subtitle {
  color: rgba(255, 255, 255, 0.9);
  font-size: 18px;
  margin: 0;
}

.mode-selector {
  display: flex;
  gap: 20px;
  padding: 30px;
  justify-content: center;
  flex-wrap: wrap;
}

.mode-card {
  background: white;
  border-radius: 24px;
  padding: 30px;
  width: 200px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
}

.mode-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.15);
}

.mode-card.active {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
}

.mode-icon {
  font-size: 56px;
  margin-bottom: 10px;
}

.mode-name {
  font-size: 22px;
  font-weight: bold;
  margin-bottom: 8px;
}

.mode-desc {
  font-size: 14px;
  opacity: 0.8;
}

.content-section {
  padding: 20px 40px 40px;
}

.difficulty-filter {
  display: flex;
  justify-content: center;
  margin-bottom: 30px;
}

.poems-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 24px;
}

.poem-card {
  background: white;
  border-radius: 20px;
  padding: 24px;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
}

.poem-card:hover {
  transform: translateY(-6px);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.15);
}

.poem-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.poem-title {
  font-size: 22px;
  margin: 0;
  color: #333;
}

.difficulty-badge {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: bold;
}

.difficulty-badge.diff-1 { background: #e8f5e3; color: #4caf50; }
.difficulty-badge.diff-2 { background: #fff3e0; color: #ff9800; }
.difficulty-badge.diff-3 { background: #ffebee; color: #f44336; }

.poem-author {
  color: #666;
  font-size: 14px;
  margin: 0 0 12px 0;
}

.poem-preview {
  color: #888;
  font-size: 14px;
  margin-bottom: 16px;
}

.pagination-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 40px;
}

.idioms-container {
  max-width: 1000px;
  margin: 0 auto;
}

.idiom-stats {
  background: white;
  border-radius: 20px;
  padding: 30px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
}

.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 48px;
  font-weight: bold;
  color: #667eea;
}

.stat-label {
  color: #666;
  font-size: 16px;
}

.idioms-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
}

.idiom-card {
  background: white;
  border-radius: 16px;
  padding: 24px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}

.idiom-card:hover {
  transform: scale(1.05);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.idiom-text {
  font-size: 24px;
  font-weight: bold;
  color: #333;
  margin-bottom: 8px;
}

.idiom-pinyin {
  color: #888;
  font-size: 14px;
}

/* 弹窗样式 */
.poem-dialog :deep(.el-dialog__body) {
  padding: 30px;
}

.poem-detail {
  text-align: center;
}

.detail-header {
  margin-bottom: 24px;
}

.detail-title {
  font-size: 32px;
  color: #333;
  margin: 0 0 10px 0;
}

.detail-author {
  color: #666;
  font-size: 16px;
}

.poem-content-display {
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  border-radius: 16px;
  padding: 30px;
  margin: 24px 0;
}

.content-text {
  font-size: 22px;
  line-height: 2;
  color: #333;
  font-weight: 500;
}

.poem-translation,
.quiz-section {
  text-align: left;
  margin: 24px 0;
  padding: 20px;
  background: #f9f9f9;
  border-radius: 12px;
}

.poem-translation h4,
.quiz-section h4 {
  margin: 0 0 12px 0;
  color: #667eea;
}

.detail-actions {
  margin-top: 30px;
}

.idiom-title {
  font-size: 36px;
  color: #333;
  margin: 0 0 10px 0;
}

.idiom-pinyin-large {
  font-size: 18px;
  color: #666;
  margin: 0 0 24px 0;
}

.idiom-explanation,
.idiom-example {
  text-align: left;
  padding: 16px;
  background: #f5f5f5;
  border-radius: 12px;
  margin-bottom: 16px;
}

.idiom-explanation h4,
.idiom-example h4 {
  margin: 0 0 8px 0;
  color: #667eea;
}

/* 结果弹窗 */
.result-content {
  text-align: center;
  padding: 20px;
}

.result-score-circle {
  width: 150px;
  height: 150px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  margin: 0 auto 24px;
  box-shadow: 0 8px 32px rgba(102, 126, 234, 0.4);
}

.score-value {
  font-size: 56px;
  font-weight: bold;
  color: white;
}

.score-label {
  color: rgba(255, 255, 255, 0.9);
  font-size: 18px;
}

.result-message {
  font-size: 24px;
  color: #333;
  margin: 0 0 30px 0;
}

.result-rewards {
  display: flex;
  justify-content: center;
  gap: 20px;
}

.reward-item {
  background: #fff9e6;
  border: 2px solid #ffd666;
  border-radius: 12px;
  padding: 12px 24px;
  font-size: 16px;
  color: #d48806;
}

.reward-icon {
  font-size: 20px;
  margin-right: 8px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* AI Loading Wrapper */
.ai-loading-wrapper {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 400px;
}

/* AI Fill Badge */
.ai-fill-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
  padding: 8px 20px;
  border-radius: 20px;
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 20px;
  box-shadow: 0 4px 12px rgba(240, 147, 251, 0.4);
}

.ai-question-wrapper {
  max-width: 800px;
  margin: 0 auto;
}
</style>
