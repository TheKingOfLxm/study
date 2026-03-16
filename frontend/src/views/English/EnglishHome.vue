<template>
  <div class="english-home">
    <!-- 头部横幅 -->
    <div class="header-banner">
      <div class="banner-content">
        <h1 class="page-title">英语学习</h1>
        <p class="subtitle">单词记忆 | 发音练习 | 趣味学习</p>
      </div>
    </div>

    <!-- 学习模式选择 -->
    <div class="mode-selector">
      <div
        :class="['mode-card', currentMode === 'cards' ? 'active' : '']"
        @click="switchMode('cards')"
      >
        <div class="mode-icon">📚</div>
        <div class="mode-name">单词卡片</div>
        <div class="mode-desc">逐个学习单词</div>
      </div>
      <div
        :class="['mode-card', currentMode === 'quiz' ? 'active' : '']"
        @click="switchMode('quiz')"
      >
        <div class="mode-icon">✏️</div>
        <div class="mode-name">单词测试</div>
        <div class="mode-desc">检验学习成果</div>
      </div>
      <div
        :class="['mode-card', currentMode === 'daily' ? 'active' : '']"
        @click="switchMode('daily')"
      >
        <div class="mode-icon">📅</div>
        <div class="mode-name">每日单词</div>
        <div class="mode-desc">每天学5个新词</div>
      </div>
    </div>

    <!-- 单词卡片模式 -->
    <transition name="fade" mode="out-in">
      <div v-if="currentMode === 'cards'" key="cards" class="content-section">
        <!-- 分类筛选 -->
        <div class="filter-bar">
          <el-select
            v-model="selectedCategory"
            placeholder="选择分类"
            size="large"
            @change="loadWords"
            clearable
          >
            <el-option label="全部" value="" />
            <el-option
              v-for="cat in categories"
              :key="cat"
              :label="cat"
              :value="cat"
            />
          </el-select>

          <el-select
            v-model="selectedDifficulty"
            placeholder="选择难度"
            size="large"
            @change="loadWords"
            clearable
          >
            <el-option label="全部" value="" />
            <el-option label="简单" :value="1" />
            <el-option label="中等" :value="2" />
            <el-option label="困难" :value="3" />
          </el-select>
        </div>

        <!-- 单词卡片网格 -->
        <div v-loading="loading" class="words-grid">
          <div
            v-for="word in words"
            :key="word.id"
            class="word-card"
            @click="showWordDetail(word)"
          >
            <div class="word-header">
              <span class="word-text">{{ word.word }}</span>
              <el-button
                type="primary"
                :icon="VideoPlay"
                circle
                size="small"
                @click.stop="playAudio(word.word)"
              />
            </div>
            <div class="word-phonetic" v-if="word.phonetic">{{ word.phonetic }}</div>
            <div class="word-category" v-if="word.category">
              <el-tag size="small" type="info">{{ word.category }}</el-tag>
            </div>
          </div>
        </div>

        <!-- 分页 -->
        <div v-if="wordTotal > wordPageSize" class="pagination-wrapper">
          <el-pagination
            v-model:current-page="wordPage"
            :page-size="wordPageSize"
            :total="wordTotal"
            layout="prev, pager, next"
            @current-change="loadWords"
          />
        </div>
      </div>
    </transition>

    <!-- 单词测试模式 -->
    <transition name="fade" mode="out-in">
      <div v-if="currentMode === 'quiz'" key="quiz" class="content-section">
        <!-- AI Loading -->
        <div v-if="aiLoading" class="ai-loading-wrapper">
          <AILoading state="generating" :show-progress="false" />
        </div>

        <!-- AI Question Display -->
        <div v-else-if="showAIQuestion && aiQuestionData" class="ai-question-wrapper">
          <div class="ai-quiz-badge">
            <span class="badge-icon">✨</span>
            <span>AI 生成题目</span>
          </div>
          <AIQuestionCard
            :question="aiQuestionData"
            @submit="handleAISubmit"
            @next="handleNextAIQuestion"
          />
        </div>

        <div v-else-if="!quizStarted" class="quiz-setup">
          <div class="setup-card">
            <h2>单词测试</h2>
            <p class="setup-desc">检验你的单词掌握程度</p>

            <div class="option-group">
              <label class="option-label">测试类型</label>
              <el-radio-group v-model="quizType" size="large">
                <el-radio-button value="translation">英译中</el-radio-button>
                <el-radio-button value="spelling">拼写测试</el-radio-button>
                <el-radio-button value="mixed">混合模式</el-radio-button>
              </el-radio-group>
            </div>

            <div class="option-group">
              <label class="option-label">题目数量</label>
              <el-radio-group v-model="quizCount" size="large">
                <el-radio-button :label="10">10题</el-radio-button>
                <el-radio-button :label="20">20题</el-radio-button>
              </el-radio-group>
            </div>

            <el-button
              type="primary"
              size="large"
              round
              class="start-btn"
              @click="startQuiz"
            >
              开始测试
            </el-button>
          </div>
        </div>

        <!-- 答题界面 -->
        <div v-else class="quiz-panel">
          <!-- 进度 -->
          <div class="quiz-progress">
            <span>第 {{ currentQuizIndex + 1 }} / {{ quizWords.length }} 题</span>
            <el-progress
              :percentage="((currentQuizIndex + 1) / quizWords.length) * 100"
              :show-text="false"
            />
          </div>

          <!-- 题目卡片 -->
          <div class="quiz-card">
            <!-- 英译中模式 -->
            <div v-if="currentQuizMode === 'translation'" class="quiz-translation">
              <div class="quiz-word">{{ currentQuizWord?.word }}</div>
              <div class="quiz-phonetic">{{ currentQuizWord?.phonetic }}</div>
              <el-button
                type="primary"
                :icon="VideoPlay"
                circle
                size="large"
                class="audio-btn"
                @click="playAudio(currentQuizWord?.word)"
              />
              <div class="quiz-options">
                <div
                  v-for="option in currentQuizOptions"
                  :key="option"
                  :class="['quiz-option', { selected: quizAnswer === option }]"
                  @click="selectAnswer(option)"
                >
                  {{ option }}
                </div>
              </div>
            </div>

            <!-- 拼写模式 -->
            <div v-if="currentQuizMode === 'spelling'" class="quiz-spelling">
              <div class="quiz-translation-text">{{ currentQuizWord?.translation }}</div>
              <div class="quiz-hint">请拼写对应的英文单词</div>
              <el-input
                v-model="spellingAnswer"
                size="large"
                placeholder="输入单词..."
                class="spelling-input"
                @keyup.enter="submitQuizAnswer"
              />
              <el-button
                type="primary"
                :icon="VideoPlay"
                circle
                size="large"
                class="audio-btn"
                @click="playAudio(currentQuizWord?.word)"
              />
            </div>
          </div>

          <!-- 操作按钮 -->
          <div class="quiz-actions">
            <el-button size="large" round @click="skipQuiz">跳过</el-button>
            <el-button type="primary" size="large" round @click="submitQuizAnswer">
              {{ currentQuizIndex < quizWords.length - 1 ? '下一题' : '提交' }}
            </el-button>
          </div>
        </div>
      </div>
    </transition>

    <!-- 每日单词模式 -->
    <transition name="fade" mode="out-in">
      <div v-if="currentMode === 'daily'" key="daily" class="content-section">
        <div v-loading="loading" class="daily-container">
          <div class="daily-header">
            <div class="daily-date">{{ todayDate }}</div>
            <div class="daily-title">今日单词</div>
          </div>

          <div class="daily-words">
            <div
              v-for="(word, index) in dailyWords"
              :key="word.id"
              :class="['daily-word-card', `delay-${index}`]"
            >
              <div class="daily-word-number">{{ String(index + 1).padStart(2, '0') }}</div>
              <div class="daily-word-content">
                <div class="daily-word-text">{{ word.word }}</div>
                <div class="daily-word-phonetic" v-if="word.phonetic">{{ word.phonetic }}</div>
                <div class="daily-word-translation">{{ word.translation }}</div>
                <div class="daily-word-example" v-if="word.example">
                  "{{ word.example }}"
                </div>
              </div>
              <el-button
                type="primary"
                :icon="VideoPlay"
                circle
                @click="playAudio(word.word)"
              />
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- 单词详情弹窗 -->
    <el-dialog
      v-model="wordDialogVisible"
      title=""
      width="60%"
      class="word-dialog"
    >
      <div v-if="selectedWord" class="word-detail">
        <div class="detail-header">
          <h2 class="detail-word">{{ selectedWord.word }}</h2>
          <el-button
            type="primary"
            :icon="VideoPlay"
            circle
            size="large"
            @click="playAudio(selectedWord.word)"
          />
        </div>

        <div class="detail-phonetic" v-if="selectedWord.phonetic">
          {{ selectedWord.phonetic }}
        </div>

        <div class="detail-translation">
          <span class="label">中文意思</span>
          <span class="content">{{ selectedWord.translation }}</span>
        </div>

        <div class="detail-example" v-if="selectedWord.example">
          <span class="label">例句</span>
          <p class="content">{{ selectedWord.example }}</p>
        </div>

        <div class="detail-meta">
          <el-tag v-if="selectedWord.category" type="info">{{ selectedWord.category }}</el-tag>
          <el-tag :type="getDifficultyType(selectedWord.difficulty)">
            {{ getDifficultyText(selectedWord.difficulty) }}
          </el-tag>
        </div>
      </div>
    </el-dialog>

    <!-- 测试结果弹窗 -->
    <el-dialog v-model="resultDialogVisible" title="" width="60%" class="result-dialog">
      <div class="result-content">
        <div class="result-score">
          <div class="score-circle">
            <div class="score-value">{{ quizResult?.score || 0 }}</div>
            <div class="score-label">分</div>
          </div>
          <h2 class="result-title">{{ getResultMessage() }}</h2>
          <p class="result-stats">
            正确 {{ quizResult?.correct || 0 }} / {{ quizResult?.total || 0 }} 题
          </p>
        </div>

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

        <!-- 错题回顾 -->
        <div v-if="wrongWords.length > 0" class="wrong-words">
          <h4>错题回顾</h4>
          <div class="wrong-list">
            <div v-for="item in wrongWords" :key="item.id" class="wrong-item">
              <span class="wrong-word">{{ item.word }}</span>
              <span class="wrong-answer">{{ item.userAnswer }}</span>
              <span class="correct-answer">{{ item.translation }}</span>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <el-button size="large" round @click="resetQuiz">再测一次</el-button>
        <el-button type="primary" size="large" round @click="resultDialogVisible = false">
          完成
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { VideoPlay } from '@element-plus/icons-vue'
import api from '@/utils/api'
import AILoading from '@/components/common/AILoading.vue'
import AIQuestionCard from '@/components/common/AIQuestionCard.vue'

const currentMode = ref('cards')
const loading = ref(false)
const aiLoading = ref(false)

// 单词卡片相关
const words = ref([])
const categories = ref([])
const wordPage = ref(1)
const wordPageSize = ref(24)
const wordTotal = ref(0)
const selectedCategory = ref('')
const selectedDifficulty = ref(null)
const wordDialogVisible = ref(false)
const selectedWord = ref(null)

// 测试相关
const quizStarted = ref(false)
const quizType = ref('translation')
const quizCount = ref(10)
const quizWords = ref([])
const currentQuizIndex = ref(0)
const currentQuizMode = ref('translation')
const quizAnswer = ref('')
const spellingAnswer = ref('')
const currentQuizOptions = ref([])
const resultDialogVisible = ref(false)
const quizResult = ref(null)
const wrongWords = ref([])
const showAIQuestion = ref(false)
const aiQuestionData = ref(null)

// 每日单词相关
const dailyWords = ref([])
const todayDate = computed(() => {
  const now = new Date()
  return `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`
})

const switchMode = (mode) => {
  currentMode.value = mode
  if (mode === 'daily' && dailyWords.value.length === 0) {
    loadDailyWords()
  }
}

const loadWords = async () => {
  loading.value = true
  try {
    const params = { page: wordPage.value, limit: wordPageSize.value }
    if (selectedCategory.value) params.category = selectedCategory.value
    if (selectedDifficulty.value) params.difficulty = selectedDifficulty.value

    const res = await api.get('/english/words', { params })
    words.value = res.data.words
    wordTotal.value = res.data.total
    categories.value = res.data.categories || []
  } catch (error) {
    ElMessage.error('加载单词失败')
  } finally {
    loading.value = false
  }
}

const showWordDetail = (word) => {
  selectedWord.value = word
  wordDialogVisible.value = true
}

const playAudio = (word) => {
  // 使用有道TTS
  const audio = new Audio(`https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(word)}&type=1`)
  audio.play().catch(() => {
    ElMessage.warning('播放失败，请检查网络连接')
  })
}

const getDifficultyType = (level) => {
  const map = { 1: 'success', 2: 'warning', 3: 'danger' }
  return map[level] || 'info'
}

const getDifficultyText = (level) => {
  const map = { 1: '简单', 2: '中等', 3: '困难' }
  return map[level] || '简单'
}

// 测试相关方法
const startQuiz = async () => {
  aiLoading.value = true

  try {
    // Call AI API to generate quiz questions
    const res = await api.post('/ai/generate-question', {
      subject: 'english',
      type: quizType.value === 'spelling' ? 'word-spelling' : 'word-translation',
      grade: 4,
      difficulty: 2,
      count: quizCount.value
    })

    setTimeout(async () => {
      aiLoading.value = false

      // Use AI generated questions if available
      if (res.data.questions && res.data.questions.length > 0) {
        quizWords.value = res.data.questions
        showAIQuestion.value = true
        aiQuestionData.value = res.data.questions[0]
      } else {
        // Fallback to regular words
        try {
          const wordRes = await api.get('/english/words', {
            params: { limit: quizCount.value }
          })
          quizWords.value = (wordRes.data.words || []).sort(() => Math.random() - 0.5)
        } catch (e) {
          quizWords.value = []
        }
      }

      currentQuizIndex.value = 0
      quizStarted.value = true
      setupQuizQuestion()
    }, 1500)
  } catch (error) {
    aiLoading.value = false
    ElMessage.error('获取测试题失败')
  }
}

const setupQuizQuestion = () => {
  const word = quizWords.value[currentQuizIndex.value]
  currentQuizMode.value = quizType.value === 'mixed'
    ? (Math.random() > 0.5 ? 'translation' : 'spelling')
    : quizType.value

  quizAnswer.value = ''
  spellingAnswer.value = ''

  if (currentQuizMode.value === 'translation') {
    // 生成选项（1个正确 + 3个错误）
    const allWords = words.value.length > 0 ? words.value : quizWords.value
    const options = [word.translation]
    const otherWords = allWords.filter(w => w.id !== word.id)

    for (let i = 0; i < 3 && i < otherWords.length; i++) {
      options.push(otherWords[i].translation)
    }
    currentQuizOptions.value = options.sort(() => Math.random() - 0.5)
  }
}

const currentQuizWord = computed(() => quizWords.value[currentQuizIndex.value])

const selectAnswer = (option) => {
  quizAnswer.value = option
}

const submitQuizAnswer = () => {
  if (currentQuizMode.value === 'translation' && !quizAnswer.value) {
    ElMessage.warning('请选择答案')
    return
  }
  if (currentQuizMode.value === 'spelling' && !spellingAnswer.value.trim()) {
    ElMessage.warning('请输入单词')
    return
  }

  if (currentQuizIndex.value < quizWords.value.length - 1) {
    currentQuizIndex.value++
    setupQuizQuestion()
  } else {
    submitQuiz()
  }
}

const skipQuiz = () => {
  if (currentQuizIndex.value < quizWords.value.length - 1) {
    currentQuizIndex.value++
    setupQuizQuestion()
  } else {
    submitQuiz()
  }
}

const submitQuiz = async () => {
  try {
    const answers = quizWords.value.map((word, index) => {
      const mode = quizType.value === 'mixed'
        ? (index % 2 === 0 ? 'translation' : 'spelling')
        : quizType.value

      let userAnswer = ''
      let type = ''

      if (mode === 'translation') {
        type = 'select'
        userAnswer = word.translation
      } else {
        type = 'spelling'
        userAnswer = word.word
      }

      return {
        id: word.id,
        type,
        userAnswer,
        selected: word.translation
      }
    })

    const res = await api.post('/english/quiz', { answers })
    quizResult.value = res.data
    wrongWords.value = res.data.results?.filter(r => !r.isCorrect) || []
    resultDialogVisible.value = true
  } catch (error) {
    ElMessage.error('提交测试失败')
  }
}

const resetQuiz = () => {
  quizStarted.value = false
  resultDialogVisible.value = false
  quizWords.value = []
  currentQuizIndex.value = 0
  wrongWords.value = []
}

const getResultMessage = () => {
  const score = quizResult.value?.score || 0
  if (score === 100) return '太棒了！满分！🎉'
  if (score >= 80) return '很棒！继续加油！'
  if (score >= 60) return '不错，再接再厉！'
  return '再试一次吧！💪'
}

const handleAISubmit = (result) => {
  // Handle AI question submission
  if (currentQuizIndex.value < quizWords.value.length - 1) {
    currentQuizIndex.value++
    aiQuestionData.value = quizWords.value[currentQuizIndex.value]
  } else {
    submitQuiz()
  }
}

const handleNextAIQuestion = () => {
  handleAISubmit()
}

// 每日单词
const loadDailyWords = async () => {
  loading.value = true
  try {
    const res = await api.get('/english/daily')
    dailyWords.value = res.data.words
  } catch (error) {
    ElMessage.error('加载每日单词失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadWords()
})
</script>

<style scoped>
.english-home {
  min-height: 100vh;
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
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
  gap: 16px;
  padding: 30px;
  justify-content: center;
  flex-wrap: wrap;
}

.mode-card {
  background: white;
  border-radius: 20px;
  padding: 24px;
  width: 180px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
}

.mode-card:hover {
  transform: translateY(-6px);
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.15);
}

.mode-card.active {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  color: white;
}

.mode-icon {
  font-size: 48px;
  margin-bottom: 8px;
}

.mode-name {
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 6px;
}

.mode-desc {
  font-size: 13px;
  opacity: 0.8;
}

.content-section {
  padding: 20px 40px 40px;
}

/* 单词卡片模式 */
.filter-bar {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-bottom: 30px;
}

.words-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 20px;
}

.word-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.word-card:hover {
  transform: translateY(-6px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.15);
}

.word-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.word-text {
  font-size: 24px;
  font-weight: bold;
  color: #11998e;
}

.word-phonetic {
  color: #666;
  font-size: 14px;
  margin-bottom: 8px;
}

.word-category {
  margin-top: auto;
}

.pagination-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 40px;
}

/* 测试设置 */
.quiz-setup {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 400px;
}

.setup-card {
  background: white;
  border-radius: 24px;
  padding: 40px;
  width: 100%;
  max-width: 500px;
  text-align: center;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
}

.setup-card h2 {
  font-size: 28px;
  color: #333;
  margin: 0 0 10px 0;
}

.setup-desc {
  color: #666;
  font-size: 16px;
  margin: 0 0 30px 0;
}

.option-group {
  margin-bottom: 24px;
  text-align: left;
}

.option-label {
  display: block;
  font-size: 16px;
  color: #666;
  margin-bottom: 12px;
  font-weight: 500;
}

.start-btn {
  width: 200px;
  height: 50px;
  font-size: 18px;
  margin-top: 10px;
}

/* 答题界面 */
.quiz-panel {
  max-width: 700px;
  margin: 0 auto;
}

.quiz-progress {
  background: white;
  border-radius: 12px;
  padding: 16px 20px;
  margin-bottom: 24px;
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 16px;
  color: #666;
}

.quiz-card {
  background: white;
  border-radius: 24px;
  padding: 40px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  margin-bottom: 24px;
  min-height: 300px;
}

.quiz-translation {
  text-align: center;
}

.quiz-word {
  font-size: 48px;
  font-weight: bold;
  color: #11998e;
  margin-bottom: 12px;
}

.quiz-phonetic {
  font-size: 20px;
  color: #666;
  margin-bottom: 24px;
}

.audio-btn {
  margin-bottom: 30px;
}

.quiz-options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-top: 20px;
}

.quiz-option {
  background: #f5f5f5;
  border: 2px solid transparent;
  border-radius: 12px;
  padding: 20px;
  text-align: center;
  font-size: 18px;
  cursor: pointer;
  transition: all 0.3s;
}

.quiz-option:hover {
  background: #e8f5e9;
}

.quiz-option.selected {
  border-color: #11998e;
  background: #e8f5e9;
  color: #11998e;
  font-weight: bold;
}

.quiz-spelling {
  text-align: center;
  padding: 20px 0;
}

.quiz-translation-text {
  font-size: 32px;
  font-weight: bold;
  color: #333;
  margin-bottom: 12px;
}

.quiz-hint {
  color: #888;
  font-size: 16px;
  margin-bottom: 24px;
}

.spelling-input {
  max-width: 300px;
  margin: 0 auto 24px;
}

.spelling-input :deep(.el-input__inner) {
  font-size: 24px;
  text-align: center;
}

.quiz-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
}

/* 每日单词 */
.daily-container {
  max-width: 900px;
  margin: 0 auto;
}

.daily-header {
  background: white;
  border-radius: 16px;
  padding: 30px;
  text-align: center;
  margin-bottom: 30px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}

.daily-date {
  color: #11998e;
  font-size: 14px;
  margin-bottom: 8px;
}

.daily-title {
  font-size: 28px;
  color: #333;
  font-weight: bold;
}

.daily-words {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.daily-word-card {
  background: white;
  border-radius: 16px;
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 20px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  animation: slideIn 0.5s ease-out backwards;
}

.daily-word-card.delay-0 { animation-delay: 0.1s; }
.daily-word-card.delay-1 { animation-delay: 0.2s; }
.daily-word-card.delay-2 { animation-delay: 0.3s; }
.daily-word-card.delay-3 { animation-delay: 0.4s; }
.daily-word-card.delay-4 { animation-delay: 0.5s; }

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateX(-30px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.daily-word-number {
  font-size: 36px;
  font-weight: bold;
  color: #11998e;
  min-width: 50px;
  text-align: center;
}

.daily-word-content {
  flex: 1;
}

.daily-word-text {
  font-size: 24px;
  font-weight: bold;
  color: #333;
  margin-bottom: 4px;
}

.daily-word-phonetic {
  color: #666;
  font-size: 14px;
  margin-bottom: 8px;
}

.daily-word-translation {
  color: #11998e;
  font-size: 18px;
  margin-bottom: 8px;
}

.daily-word-example {
  color: #888;
  font-size: 14px;
  font-style: italic;
}

/* 单词详情弹窗 */
.word-detail {
  text-align: center;
  padding: 20px;
}

.detail-header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-bottom: 16px;
}

.detail-word {
  font-size: 42px;
  color: #11998e;
  margin: 0;
}

.detail-phonetic {
  font-size: 20px;
  color: #666;
  margin-bottom: 24px;
}

.detail-translation,
.detail-example {
  text-align: left;
  padding: 16px;
  background: #f5f5f5;
  border-radius: 12px;
  margin-bottom: 16px;
}

.detail-translation .label {
  display: block;
  font-size: 14px;
  color: #888;
  margin-bottom: 8px;
}

.detail-translation .content {
  font-size: 22px;
  color: #11998e;
  font-weight: bold;
}

.detail-example .label {
  display: block;
  font-size: 14px;
  color: #888;
  margin-bottom: 8px;
}

.detail-example .content {
  font-size: 16px;
  color: #333;
  line-height: 1.6;
  margin: 0;
}

.detail-meta {
  display: flex;
  justify-content: center;
  gap: 12px;
}

/* 结果弹窗 */
.result-content {
  text-align: center;
  padding: 20px;
}

.result-score {
  margin-bottom: 30px;
}

.score-circle {
  width: 150px;
  height: 150px;
  border-radius: 50%;
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  margin: 0 auto 20px;
  box-shadow: 0 8px 32px rgba(17, 153, 142, 0.4);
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

.result-title {
  font-size: 26px;
  color: #333;
  margin: 0 0 10px 0;
}

.result-stats {
  font-size: 18px;
  color: #666;
  margin: 0;
}

.result-rewards {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin-bottom: 30px;
}

.reward-item {
  background: #fff9e6;
  border: 2px solid #ffd666;
  border-radius: 12px;
  padding: 12px 24px;
  font-size: 16px;
  color: #d48806;
}

.reward-item.treasure {
  background: #fff0f6;
  border-color: #ffadd2;
  color: #c41d7f;
}

.reward-icon {
  font-size: 20px;
  margin-right: 8px;
}

/* 错题回顾 */
.wrong-words {
  margin-top: 30px;
  text-align: left;
}

.wrong-words h4 {
  margin: 0 0 16px 0;
  color: #f56c6c;
}

.wrong-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.wrong-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: #fef0f0;
  border-radius: 8px;
}

.wrong-word {
  font-size: 18px;
  font-weight: bold;
  color: #333;
}

.wrong-answer {
  color: #f56c6c;
}

.correct-answer {
  color: #67c23a;
  font-weight: bold;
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

/* AI Quiz Badge */
.ai-quiz-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  color: white;
  padding: 8px 20px;
  border-radius: 20px;
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 20px;
  box-shadow: 0 4px 12px rgba(17, 153, 142, 0.4);
}

.ai-question-wrapper {
  max-width: 800px;
  margin: 0 auto;
}
</style>
