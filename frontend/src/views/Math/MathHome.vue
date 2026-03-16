<template>
  <div class="math-home">
    <!-- 头部横幅 -->
    <div class="header-banner">
      <div class="banner-content">
        <h1 class="page-title">数学学习</h1>
        <p class="subtitle">口算练习 | 应用题 | 逻辑思维</p>
      </div>
    </div>

    <!-- 学习模式选择 -->
    <div class="mode-selector">
      <div
        :class="['mode-card', currentMode === 'calculation' ? 'active' : '']"
        @click="switchMode('calculation')"
      >
        <div class="mode-icon">🧮</div>
        <div class="mode-name">口算练习</div>
        <div class="mode-desc">快速计算能力</div>
      </div>
      <div
        :class="['mode-card', currentMode === 'word-problems' ? 'active' : '']"
        @click="switchMode('word-problems')"
      >
        <div class="mode-icon">📝</div>
        <div class="mode-name">应用题</div>
        <div class="mode-desc">实际问题解决</div>
      </div>
    </div>

    <!-- 口算练习模式 -->
    <transition name="fade" mode="out-in">
      <div v-if="currentMode === 'calculation'" key="calculation" class="content-section">
        <!-- AI Loading -->
        <div v-if="aiLoading" class="ai-loading-wrapper">
          <AILoading state="generating" :show-progress="false" />
        </div>

        <!-- 未开始状态 -->
        <div v-else-if="!quizStarted" class="setup-panel">
          <div class="setup-card">
            <h2>开始口算练习</h2>

            <div class="option-group">
              <label class="option-label">题目数量</label>
              <el-radio-group v-model="problemCount" size="large">
                <el-radio-button :label="10">10题</el-radio-button>
                <el-radio-button :label="20">20题</el-radio-button>
                <el-radio-button :label="30">30题</el-radio-button>
              </el-radio-group>
            </div>

            <div class="option-group">
              <label class="option-label">难度等级</label>
              <el-radio-group v-model="difficulty" size="large">
                <el-radio-button :label="1">简单</el-radio-button>
                <el-radio-button :label="2">中等</el-radio-button>
                <el-radio-button :label="3">困难</el-radio-button>
              </el-radio-group>
            </div>

            <div class="difficulty-preview">
              <div class="preview-title">难度预览</div>
              <div class="preview-content">
                <span v-if="difficulty === 1">100以内加减法</span>
                <span v-if="difficulty === 2">1000以内加减法，简单乘法</span>
                <span v-if="difficulty === 3">混合运算，乘除法</span>
              </div>
            </div>

            <el-button
              type="primary"
              size="large"
              round
              class="start-btn"
              @click="startCalculation"
            >
              开始练习
            </el-button>
          </div>
        </div>

        <!-- 答题状态 -->
        <div v-else class="quiz-panel">
          <!-- 进度条 -->
          <div class="progress-bar">
            <div class="progress-info">
              <span>第 {{ currentIndex + 1 }} 题 / 共 {{ problems.length }} 题</span>
              <span class="timer">⏱️ {{ formatTime(elapsedTime) }}</span>
            </div>
            <el-progress
              :percentage="((currentIndex + 1) / problems.length) * 100"
              :stroke-width="12"
              :show-text="false"
              color="#67c23a"
            />
          </div>

          <!-- 题目卡片 -->
          <div class="problem-card">
            <!-- AI Generated Badge -->
            <div v-if="problems[currentIndex]?.isAIGenerated" class="ai-generated-badge">
              <span class="badge-icon">✨</span>
              <span>AI 智能出题</span>
            </div>

            <div class="problem-display">
              <span class="number">{{ problems[currentIndex]?.num1 }}</span>
              <span class="operator">{{ getOperatorSymbol(problems[currentIndex]?.operation) }}</span>
              <span class="number">{{ problems[currentIndex]?.num2 }}</span>
              <span class="equals">=</span>
              <el-input
                v-model="userAnswers[currentIndex]"
                type="number"
                size="large"
                class="answer-input"
                ref="answerInputRef"
              />
            </div>

            <div class="problem-feedback" v-if="showFeedback">
              <div v-if="lastCorrect" class="feedback-correct">✓ 正确！</div>
              <div v-else class="feedback-wrong">✗ 正确答案是 {{ problems[currentIndex]?.answer }}</div>
            </div>
          </div>

          <!-- 操作按钮 -->
          <div class="quiz-actions">
            <el-button size="large" round @click="skipProblem">跳过</el-button>
            <el-button type="primary" size="large" round @click="submitAnswer">提交答案</el-button>
          </div>

          <!-- 题目导航 -->
          <div class="question-nav">
            <div
              v-for="(problem, index) in problems"
              :key="index"
              :class="[
                'nav-dot',
                { current: index === currentIndex },
                { answered: userAnswers[index] !== '' },
                { skipped: skippedProblems.includes(index) }
              ]"
              @click="goToProblem(index)"
            />
          </div>
        </div>
      </div>
    </transition>

    <!-- 应用题模式 -->
    <transition name="fade" mode="out-in">
      <div v-if="currentMode === 'word-problems'" key="word-problems" class="content-section">
        <div v-loading="loading" class="word-problems-container">
          <!-- 问题列表 -->
          <div class="problems-list">
            <div
              v-for="problem in wordProblems"
              :key="problem.id"
              class="problem-item"
              @click="openWordProblem(problem)"
            >
              <div class="problem-badge" :class="`diff-${problem.difficulty}`">
                {{ getDifficultyText(problem.difficulty) }}
              </div>
              <div class="problem-content">{{ problem.question }}</div>
              <el-icon class="arrow-icon"><ArrowRight /></el-icon>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- 口算结果弹窗 -->
    <el-dialog v-model="resultDialogVisible" title="" width="80%" class="result-dialog">
      <div class="result-content">
        <div class="result-header">
          <div class="score-circle">
            <div class="score-value">{{ quizResult?.score || 0 }}</div>
            <div class="score-label">分</div>
          </div>
          <h2 class="result-title">{{ getResultTitle() }}</h2>
          <p class="result-stats">
            正确 {{ quizResult?.correct || 0 }} / {{ quizResult?.total || 0 }} 题
          </p>
        </div>

        <!-- AI Analysis Report -->
        <div v-if="aiAnalysisData" class="ai-analysis-section">
          <AIAnalysisReport
            :analysis-data="aiAnalysisData"
            @retry="handleRetryMistakes"
            @continue="handleContinuePractice"
            @practice="handleStartPractice"
            @home="handleBackToHome"
          />
        </div>

        <div class="result-details">
          <div class="detail-item">
            <span class="detail-label">用时</span>
            <span class="detail-value">{{ formatTime(elapsedTime) }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">平均每题</span>
            <span class="detail-value">{{ Math.round(elapsedTime / problems.length) }}秒</span>
          </div>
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
        <div v-if="wrongAnswers.length > 0" class="wrong-answers">
          <h4>错题回顾</h4>
          <div class="wrong-list">
            <div v-for="item in wrongAnswers" :key="item.id" class="wrong-item">
              <span class="wrong-problem">
                {{ item.num1 }} {{ getOperatorSymbol(item.operation) }} {{ item.num2 }} =
              </span>
              <span class="wrong-answer">{{ item.userAnswer }}</span>
              <span class="correct-answer">{{ item.answer }}</span>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <el-button size="large" round @click="resetQuiz">再练一次</el-button>
        <el-button type="primary" size="large" round @click="resultDialogVisible = false">
          完成
        </el-button>
      </template>
    </el-dialog>

    <!-- 应用题详情弹窗 -->
    <el-dialog
      v-model="problemDialogVisible"
      title=""
      width="70%"
      class="problem-dialog"
    >
      <div v-if="selectedProblem" class="problem-detail">
        <div class="problem-badge-large" :class="`diff-${selectedProblem.difficulty}`">
          {{ getDifficultyText(selectedProblem.difficulty) }}
        </div>
        <h3 class="problem-question">{{ selectedProblem.question }}</h3>

        <div v-if="!showSolution" class="answer-section">
          <el-input
            v-model="wordProblemAnswer"
            type="textarea"
            :rows="3"
            placeholder="请输入你的答案和计算过程..."
            class="answer-textarea"
          />
        </div>

        <div v-else class="solution-section">
          <div class="solution-content">
            <h4>答案解析</h4>
            <p>{{ selectedProblem.explanation }}</p>
          </div>
          <div v-if="submitResult" class="submit-result">
            <el-result
              :icon="submitResult.isCorrect ? 'success' : 'error'"
              :title="submitResult.isCorrect ? '回答正确！' : '继续加油！'"
            >
              <template #sub-title>
                <span class="exp-gain">+{{ submitResult.expGained }} 经验值</span>
              </template>
            </el-result>
          </div>
        </div>

        <div class="problem-actions">
          <el-button v-if="!showSolution" @click="problemDialogVisible = false">取消</el-button>
          <el-button v-if="!showSolution" type="primary" @click="submitWordProblem">提交答案</el-button>
          <el-button v-if="showSolution" type="primary" @click="closeWordProblem">关闭</el-button>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { ArrowRight } from '@element-plus/icons-vue'
import api from '@/utils/api'
import AILoading from '@/components/common/AILoading.vue'
import AIQuestionCard from '@/components/common/AIQuestionCard.vue'
import AIAnalysisReport from '@/components/common/AIAnalysisReport.vue'

const currentMode = ref('calculation')
const loading = ref(false)
const aiLoading = ref(false)

// 口算相关
const quizStarted = ref(false)
const problemCount = ref(10)
const difficulty = ref(1)
const problems = ref([])
const userAnswers = ref([])
const currentIndex = ref(0)
const skippedProblems = ref([])
const elapsedTime = ref(0)
const timerInterval = ref(null)
const showFeedback = ref(false)
const lastCorrect = ref(false)
const resultDialogVisible = ref(false)
const quizResult = ref(null)
const wrongAnswers = ref([])
const answerInputRef = ref(null)
const aiAnalysisVisible = ref(false)
const aiAnalysisData = ref(null)

// 应用题相关
const wordProblems = ref([])
const problemDialogVisible = ref(false)
const selectedProblem = ref(null)
const wordProblemAnswer = ref('')
const showSolution = ref(false)
const submitResult = ref(null)

const switchMode = (mode) => {
  currentMode.value = mode
  if (mode === 'word-problems' && wordProblems.value.length === 0) {
    loadWordProblems()
  }
}

const getOperatorSymbol = (op) => {
  const map = { '+': '+', '-': '-', '*': '×', '/': '÷' }
  return map[op] || op
}

const getDifficultyText = (level) => {
  const map = { 1: '简单', 2: '中等', 3: '困难' }
  return map[level] || '简单'
}

const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

const startCalculation = async () => {
  // Show AI loading
  aiLoading.value = true

  try {
    // Call AI API to generate questions
    const res = await api.post('/ai/generate-question', {
      subject: 'math',
      type: 'calculation',
      grade: 4,
      difficulty: difficulty.value,
      count: problemCount.value
    })

    problems.value = res.data.questions || res.data.problems
    userAnswers.value = new Array(problemCount.value).fill('')
    currentIndex.value = 0
    skippedProblems.value = []
    elapsedTime.value = 0

    // Hide AI loading and start quiz
    setTimeout(() => {
      aiLoading.value = false
      quizStarted.value = true

      // 启动计时器
      timerInterval.value = setInterval(() => {
        elapsedTime.value++
      }, 1000)

      // 聚焦输入框
      nextTick(() => {
        answerInputRef.value?.focus()
      })
    }, 1500)
  } catch (error) {
    aiLoading.value = false
    ElMessage.error('获取题目失败')
  }
}

const submitAnswer = () => {
  const answer = parseInt(userAnswers.value[currentIndex.value])
  const correct = problems.value[currentIndex.value].answer

  if (isNaN(answer)) {
    ElMessage.warning('请输入答案')
    return
  }

  showFeedback.value = true
  lastCorrect.value = answer === correct

  setTimeout(() => {
    showFeedback.value = false
    if (currentIndex.value < problems.value.length - 1) {
      currentIndex.value++
      nextTick(() => {
        answerInputRef.value?.focus()
      })
    } else {
      submitCalculation()
    }
  }, 800)
}

const skipProblem = () => {
  skippedProblems.value.push(currentIndex.value)
  if (currentIndex.value < problems.value.length - 1) {
    currentIndex.value++
    nextTick(() => {
      answerInputRef.value?.focus()
    })
  } else {
    submitCalculation()
  }
}

const goToProblem = (index) => {
  currentIndex.value = index
  nextTick(() => {
    answerInputRef.value?.focus()
  })
}

const submitCalculation = async () => {
  clearInterval(timerInterval.value)

  const answers = problems.value.map((p, i) => ({
    id: p.id,
    num1: p.num1,
    num2: p.num2,
    operation: p.operation,
    correctAnswer: p.answer,
    userAnswer: userAnswers.value[i],
    isAIGenerated: p.isAIGenerated || false
  }))

  try {
    const res = await api.post('/math/calculation/submit', { answers })
    quizResult.value = res.data

    // 收集错题
    wrongAnswers.value = res.data.results?.filter(r => !r.isCorrect) || []

    // Generate AI analysis
    await generateAIAnalysis(answers)

    resultDialogVisible.value = true
  } catch (error) {
    ElMessage.error('提交失败')
  }
}

const generateAIAnalysis = async (answers) => {
  try {
    const wrongQuestions = answers.filter(a => {
      const correct = a.userAnswer == a.correctAnswer
      return !correct
    })

    if (wrongQuestions.length > 0) {
      const analysisRes = await api.post('/ai/analyze-wrong', {
        wrongQuestions,
        subject: 'math',
        userId: 1 // Get from user store
      })

      aiAnalysisData.value = {
        totalScore: quizResult.value.score,
        accuracy: quizResult.value.correct / quizResult.value.total,
        correctCount: quizResult.value.correct,
        totalCount: quizResult.value.total,
        totalTime: elapsedTime.value,
        weakPoints: analysisRes.data.weakPoints || [],
        errorTypes: analysisRes.data.errorTypes || [],
        suggestions: analysisRes.data.overallAdvice || '继续努力！',
        recommendedPractice: analysisRes.data.recommendations || [],
        knowledgeStats: analysisRes.data.knowledgeStats || [],
        completedCount: quizResult.value.total
      }
    }
  } catch (error) {
    console.error('AI analysis failed:', error)
  }
}

const resetQuiz = () => {
  quizStarted.value = false
  resultDialogVisible.value = false
  aiAnalysisVisible.value = false
  problems.value = []
  userAnswers.value = []
  currentIndex.value = 0
  elapsedTime.value = 0
  wrongAnswers.value = []
  aiAnalysisData.value = null
}

const getResultTitle = () => {
  const score = quizResult.value?.score || 0
  if (score === 100) return '太棒了！满分！'
  if (score >= 80) return '很棒！继续加油！'
  if (score >= 60) return '不错，再接再厉！'
  return '再试一次吧！'
}

const loadWordProblems = async () => {
  loading.value = true
  try {
    const res = await api.get('/math/word-problems', { params: { limit: 10 } })
    wordProblems.value = res.data.problems
  } catch (error) {
    ElMessage.error('加载应用题失败')
  } finally {
    loading.value = false
  }
}

const openWordProblem = (problem) => {
  selectedProblem.value = problem
  wordProblemAnswer.value = ''
  showSolution.value = false
  submitResult.value = null
  problemDialogVisible.value = true
}

const submitWordProblem = async () => {
  if (!wordProblemAnswer.value.trim()) {
    ElMessage.warning('请输入答案')
    return
  }

  try {
    const res = await api.post(`/math/word-problems/${selectedProblem.value.id}/submit`, {
      answer: wordProblemAnswer.value,
      correctAnswer: selectedProblem.value.answer
    })
    submitResult.value = res.data
    showSolution.value = true

    // 更新用户经验
    if (res.data.expGained > 0) {
      ElMessage.success(`获得 ${res.data.expGained} 经验值！`)
    }
  } catch (error) {
    ElMessage.error('提交失败')
  }
}

const closeWordProblem = () => {
  problemDialogVisible.value = false
  // 可以在这里刷新用户数据
}

// AI Analysis handlers
const handleRetryMistakes = () => {
  // Filter and retry wrong answers
  const wrongProblems = problems.value.filter((p, i) => {
    return wrongAnswers.value.some(w => w.id === p.id)
  })

  if (wrongProblems.length > 0) {
    problems.value = wrongProblems
    userAnswers.value = new Array(wrongProblems.length).fill('')
    currentIndex.value = 0
    resultDialogVisible.value = false
    elapsedTime.value = 0

    // Restart timer
    timerInterval.value = setInterval(() => {
      elapsedTime.value++
    }, 1000)
  }
}

const handleContinuePractice = () => {
  resetQuiz()
}

const handleStartPractice = (practice) => {
  // Start recommended practice
  resultDialogVisible.value = false
  problemCount.value = practice.questionCount
  difficulty.value = practice.difficulty || difficulty.value
  startCalculation()
}

const handleBackToHome = () => {
  resetQuiz()
}

const showAIAnalysis = () => {
  resultDialogVisible.value = false
  aiAnalysisVisible.value = true
}

onMounted(() => {
  // 初始不需要加载数据，根据用户选择加载
})
</script>

<style scoped>
.math-home {
  min-height: 100vh;
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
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
  background: linear-gradient(135deg, #00c6fb 0%, #005bea 100%);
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

/* 口算设置面板 */
.setup-panel {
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

.difficulty-preview {
  background: #f5f7fa;
  border-radius: 12px;
  padding: 16px;
  margin: 24px 0;
}

.preview-title {
  font-size: 14px;
  color: #888;
  margin-bottom: 8px;
}

.preview-content {
  font-size: 16px;
  color: #333;
  font-weight: 500;
}

.start-btn {
  width: 200px;
  height: 50px;
  font-size: 18px;
  margin-top: 10px;
}

/* 答题面板 */
.quiz-panel {
  max-width: 700px;
  margin: 0 auto;
}

.progress-bar {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 24px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}

.progress-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
  font-size: 16px;
  color: #666;
}

.timer {
  font-weight: bold;
  color: #4facfe;
}

.problem-card {
  background: white;
  border-radius: 24px;
  padding: 40px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  margin-bottom: 24px;
}

.problem-display {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  font-size: 48px;
  font-weight: bold;
}

.number {
  color: #333;
}

.operator,
.equals {
  color: #4facfe;
}

.answer-input {
  width: 150px !important;
}

.answer-input :deep(.el-input__inner) {
  font-size: 48px !important;
  text-align: center;
  font-weight: bold;
  height: 70px;
}

.problem-feedback {
  margin-top: 20px;
  text-align: center;
  font-size: 20px;
  font-weight: bold;
}

.feedback-correct {
  color: #67c23a;
}

.feedback-wrong {
  color: #f56c6c;
}

.quiz-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-bottom: 24px;
}

.question-nav {
  display: flex;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
}

.nav-dot {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #e0e0e0;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s;
  font-size: 14px;
  color: #999;
}

.nav-dot.current {
  background: #4facfe;
  color: white;
  font-weight: bold;
  transform: scale(1.2);
}

.nav-dot.answered {
  background: #67c23a;
  color: white;
}

.nav-dot.skipped {
  background: #e6a23c;
  color: white;
}

/* 应用题列表 */
.word-problems-container {
  max-width: 900px;
  margin: 0 auto;
}

.problems-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.problem-item {
  background: white;
  border-radius: 16px;
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 16px;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}

.problem-item:hover {
  transform: translateX(8px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.problem-badge {
  padding: 6px 14px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: bold;
  white-space: nowrap;
}

.problem-badge.diff-1 { background: #e8f5e3; color: #4caf50; }
.problem-badge.diff-2 { background: #fff3e0; color: #ff9800; }
.problem-badge.diff-3 { background: #ffebee; color: #f44336; }

.problem-content {
  flex: 1;
  font-size: 16px;
  color: #333;
  line-height: 1.6;
}

.arrow-icon {
  color: #4facfe;
  font-size: 20px;
}

/* 结果弹窗 */
.result-content {
  text-align: center;
  padding: 20px;
}

.result-header {
  margin-bottom: 30px;
}

.score-circle {
  width: 160px;
  height: 160px;
  border-radius: 50%;
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  margin: 0 auto 20px;
  box-shadow: 0 8px 32px rgba(79, 172, 254, 0.4);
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
  font-size: 28px;
  color: #333;
  margin: 0 0 10px 0;
}

.result-stats {
  font-size: 18px;
  color: #666;
  margin: 0;
}

.result-details {
  display: flex;
  justify-content: center;
  gap: 40px;
  margin: 30px 0;
  padding: 20px;
  background: #f5f7fa;
  border-radius: 12px;
}

.detail-item {
  text-align: center;
}

.detail-label {
  display: block;
  font-size: 14px;
  color: #888;
  margin-bottom: 8px;
}

.detail-value {
  font-size: 24px;
  font-weight: bold;
  color: #4facfe;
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
.wrong-answers {
  margin-top: 30px;
  text-align: left;
}

.wrong-answers h4 {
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

.wrong-problem {
  font-size: 18px;
  font-weight: bold;
  color: #333;
}

.wrong-answer {
  color: #f56c6c;
  font-size: 18px;
  text-decoration: line-through;
}

.correct-answer {
  color: #67c23a;
  font-size: 18px;
  font-weight: bold;
}

/* 应用题详情弹窗 */
.problem-detail {
  padding: 20px;
}

.problem-badge-large {
  display: inline-block;
  padding: 8px 20px;
  border-radius: 16px;
  font-size: 14px;
  font-weight: bold;
  margin-bottom: 20px;
}

.problem-badge-large.diff-1 { background: #e8f5e3; color: #4caf50; }
.problem-badge-large.diff-2 { background: #fff3e0; color: #ff9800; }
.problem-badge-large.diff-3 { background: #ffebee; color: #f44336; }

.problem-question {
  font-size: 20px;
  line-height: 1.8;
  color: #333;
  margin: 0 0 24px 0;
}

.answer-section {
  margin: 24px 0;
}

.answer-textarea :deep(.el-textarea__inner) {
  font-size: 16px;
  line-height: 1.8;
}

.solution-section {
  margin: 24px 0;
}

.solution-content {
  background: #f0f9ff;
  border-left: 4px solid #4facfe;
  padding: 20px;
  border-radius: 8px;
  margin-bottom: 20px;
}

.solution-content h4 {
  margin: 0 0 12px 0;
  color: #4facfe;
}

.solution-content p {
  margin: 0;
  line-height: 1.8;
  color: #666;
}

.exp-gain {
  font-size: 18px;
  color: #67c23a;
  font-weight: bold;
}

.problem-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 24px;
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
  min-height: 500px;
}

/* AI Generated Badge */
.ai-generated-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: bold;
  margin-bottom: 16px;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.badge-icon {
  font-size: 16px;
  animation: sparkle 1.5s ease-in-out infinite;
}

@keyframes sparkle {
  0%, 100% { transform: scale(1) rotate(0deg); }
  50% { transform: scale(1.2) rotate(10deg); }
}

/* AI Analysis Section */
.ai-analysis-section {
  margin-top: 32px;
  padding-top: 32px;
  border-top: 2px solid #f0f0f0;
}
</style>
