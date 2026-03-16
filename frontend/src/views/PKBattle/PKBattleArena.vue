<template>
  <div class="pk-battle-arena">
    <!-- 对战状态栏 -->
    <header class="arena-header">
      <div class="header-content">
        <div class="battle-info">
          <el-button @click="exitBattle" circle>
            <el-icon><ArrowLeft /></el-icon>
          </el-button>
          <div class="mode-info">
            <span class="mode-text">{{ getModeName(mode) }}</span>
            <el-tag size="small" type="info">{{ getSubjectName(subject) }}</el-tag>
          </div>
        </div>
        <div class="timer-section" :class="{ urgent: timeLeft <= 30 }">
          <div class="timer-icon">⏱️</div>
          <div class="timer-value">{{ formatTime(timeLeft) }}</div>
        </div>
      </div>
    </header>

    <!-- 对战区域 -->
    <main class="arena-content">
      <!-- 双方信息对比 -->
      <div class="players-comparison">
        <!-- 我方 -->
        <div class="player-panel left">
          <div class="player-header">
            <el-avatar :size="60" :src="currentUser.avatar">
              {{ currentUser.nickname?.charAt(0) }}
            </el-avatar>
            <div class="player-info">
              <div class="player-name">{{ currentUser.nickname }}</div>
              <div class="player-level">Lv.{{ currentUser.level }}</div>
            </div>
          </div>
          <div class="player-score" :class="{ score领先: myScore > opponentScore }">
            <div class="score-value">{{ myScore }}</div>
            <div class="score-label">我的分数</div>
          </div>
          <div class="player-stats">
            <div class="stat-item">
              <span class="stat-label">正确</span>
              <span class="stat-value correct">{{ correctCount }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">错误</span>
              <span class="stat-value wrong">{{ wrongCount }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">正确率</span>
              <span class="stat-value">{{ accuracy }}%</span>
            </div>
          </div>
          <div class="player-pet">
            <span class="pet-emoji">{{ getPetEmoji(currentUser.petStage) }}</span>
          </div>
        </div>

        <!-- VS 分隔符 -->
        <div class="vs-divider">
          <div class="vs-text">VS</div>
          <div class="round-info">第 {{ currentQuestion }}/{{ totalQuestions }} 题</div>
        </div>

        <!-- 对方 -->
        <div class="player-panel right">
          <div class="player-header">
            <el-avatar :size="60" :src="opponent.avatar">
              {{ opponent.nickname?.charAt(0) }}
            </el-avatar>
            <div class="player-info">
              <div class="player-name">{{ opponent.nickname }}</div>
              <div class="player-level">Lv.{{ opponent.level }}</div>
            </div>
          </div>
          <div class="player-score" :class="{ score领先: opponentScore > myScore }">
            <div class="score-value">{{ opponentScore }}</div>
            <div class="score-label">对方分数</div>
          </div>
          <div class="player-status">
            <div v-if="opponentAnswering" class="answering-indicator">
              <span class="dot"></span>
              答题中...
            </div>
            <div v-else class="waiting-indicator">
              等待中
            </div>
          </div>
          <div class="player-pet">
            <span class="pet-emoji">{{ getPetEmoji(opponent.petStage) }}</span>
          </div>
        </div>
      </div>

      <!-- 答题区域 -->
      <div class="question-section" v-if="currentQuestionData">
        <div class="question-card">
          <div class="question-header">
            <el-tag :type="getDifficultyType(currentQuestionData.difficulty)">
              {{ getDifficultyText(currentQuestionData.difficulty) }}
            </el-tag>
            <div class="question-points">+{{ currentQuestionData.points }}分</div>
          </div>
          <div class="question-content">
            <div class="question-text">{{ currentQuestionData.question }}</div>
            <div v-if="currentQuestionData.imageUrl" class="question-image">
              <img :src="currentQuestionData.imageUrl" alt="题目图片">
            </div>
          </div>
          <div class="options-grid" v-if="currentQuestionData.options">
            <div
              class="option-card"
              v-for="(option, index) in currentQuestionData.options"
              :key="index"
              :class="{
                selected: selectedOption === index,
                correct: showResult && index === currentQuestionData.correctAnswer,
                wrong: showResult && selectedOption === index && index !== currentQuestionData.correctAnswer
              }"
              @click="selectOption(index)"
            >
              <div class="option-label">{{ String.fromCharCode(65 + index) }}</div>
              <div class="option-text">{{ option }}</div>
              <div class="option-icon" v-if="showResult">
                <span v-if="index === currentQuestionData.correctAnswer">✅</span>
                <span v-else-if="selectedOption === index">❌</span>
              </div>
            </div>
          </div>
          <div class="input-area" v-else>
            <el-input
              v-model="textAnswer"
              placeholder="请输入答案..."
              size="large"
              :disabled="showResult"
              @keyup.enter="submitAnswer"
            />
          </div>
          <div class="submit-section">
            <el-button
              type="primary"
              size="large"
              @click="submitAnswer"
              :disabled="!selectedOption && !textAnswer"
              :loading="submitting"
            >
              {{ showResult ? '下一题' : '提交答案' }}
            </el-button>
          </div>
        </div>

        <!-- 答题反馈 -->
        <transition name="result">
          <div v-if="showResult" class="result-feedback" :class="{ correct: isCorrect, wrong: !isCorrect }">
            <div class="feedback-icon">{{ isCorrect ? '🎉' : '😔' }}</div>
            <div class="feedback-text">
              {{ isCorrect ? '回答正确！' : '回答错误' }}
            </div>
            <div class="feedback-detail" v-if="!isCorrect">
              正确答案：{{ currentQuestionData.options ? currentQuestionData.options[currentQuestionData.correctAnswer] : currentQuestionData.correctAnswer }}
            </div>
          </div>
        </transition>
      </div>

      <!-- 对战结果 -->
      <div v-else-if="battleResult" class="battle-result-section">
        <div class="result-container">
          <div class="result-icon">{{ battleResult.win ? '🏆' : '😢' }}</div>
          <div class="result-title">{{ battleResult.win ? '恭喜胜利！' : '遗憾失败' }}</div>
          <div class="result-score">
            <span class="my-score">{{ myScore }}</span>
            <span class="vs">:</span>
            <span class="opponent-score">{{ opponentScore }}</span>
          </div>
          <div class="result-reward" v-if="battleResult.reward">
            获得积分 +{{ battleResult.reward }}
          </div>
          <div class="result-stats">
            <div class="stat-item">
              <span class="label">答题数</span>
              <span class="value">{{ totalQuestions }}</span>
            </div>
            <div class="stat-item">
              <span class="label">正确率</span>
              <span class="value">{{ accuracy }}%</span>
            </div>
            <div class="stat-item">
              <span class="label">用时</span>
              <span class="value">{{ formatTime(totalTime) }}</span>
            </div>
          </div>
          <div class="result-actions">
            <el-button @click="backToLobby">返回大厅</el-button>
            <el-button type="primary" @click="playAgain">再来一局</el-button>
          </div>
        </div>
      </div>
    </main>

    <!-- 进度条 -->
    <div class="progress-bar">
      <div class="progress-fill" :style="{ width: progress + '%' }"></div>
    </div>

    <!-- 音效 -->
    <audio ref="correctSound" src="/sounds/correct.mp3"></audio>
    <audio ref="wrongSound" src="/sounds/wrong.mp3"></audio>
    <audio ref="winSound" src="/sounds/win.mp3"></audio>
    <audio ref="loseSound" src="/sounds/lose.mp3"></audio>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft } from '@element-plus/icons-vue'
import confetti from 'canvas-confetti'
import request from '../../api/request'

const router = useRouter()
const route = useRoute()

// 路由参数
const mode = ref(route.params.mode || 'speed')
const subject = ref(route.params.subject || 'math')

// 响应式数据
const timeLeft = ref(180) // 3分钟
const currentQuestion = ref(1)
const totalQuestions = ref(10)
const myScore = ref(0)
const opponentScore = ref(0)
const correctCount = ref(0)
const wrongCount = ref(0)
const currentQuestionData = ref(null)
const selectedOption = ref(null)
const textAnswer = ref('')
const showResult = ref(false)
const isCorrect = ref(false)
const submitting = ref(false)
const opponentAnswering = ref(false)
const battleResult = ref(null)
const totalTime = ref(0)

const currentUser = ref({
  nickname: '',
  level: 1,
  avatar: '',
  petStage: 1
})

const opponent = ref({
  nickname: 'AI对手',
  level: 1,
  avatar: '',
  petStage: 1
})

// 计算属性
const accuracy = computed(() => {
  const total = correctCount.value + wrongCount.value
  return total > 0 ? Math.round((correctCount.value / total) * 100) : 0
})

const progress = computed(() => {
  return (currentQuestion.value / totalQuestions.value) * 100
})

// 获取模式名称
const getModeName = (mode) => {
  const names = {
    speed: '速度赛',
    accuracy: '准确率赛',
    challenge: '答题对战'
  }
  return names[mode] || '对战模式'
}

// 获取学科名称
const getSubjectName = (subject) => {
  const names = {
    math: '数学',
    chinese: '语文',
    english: '英语',
    mixed: '综合'
  }
  return names[subject] || '综合'
}

// 获取难度类型
const getDifficultyType = (difficulty) => {
  const types = {
    easy: 'success',
    medium: 'warning',
    hard: 'danger'
  }
  return types[difficulty] || 'info'
}

// 获取难度文本
const getDifficultyText = (difficulty) => {
  const texts = {
    easy: '简单',
    medium: '中等',
    hard: '困难'
  }
  return texts[difficulty] || '未知'
}

// 获取宠物图标
const getPetEmoji = (stage) => {
  const emojis = {
    1: '🥚',
    2: '🐲',
    3: '🔥',
    4: '🐉',
    5: '👑',
    6: '🌟'
  }
  return emojis[stage] || '🥚'
}

// 格式化时间
const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

// 选择选项
const selectOption = (index) => {
  if (showResult.value) return
  selectedOption.value = index
}

// 提交答案
const submitAnswer = async () => {
  if (showResult.value) {
    // 下一题
    nextQuestion()
    return
  }

  if (selectedOption.value === null && !textAnswer.value) {
    ElMessage.warning('请先选择或输入答案')
    return
  }

  submitting.value = true
  try {
    // 获取用户答案
    let userAnswer
    if (selectedOption.value !== null) {
      // 选择题：比较选项内容而不是索引
      userAnswer = currentQuestionData.value.options[selectedOption.value]
    } else {
      userAnswer = textAnswer.value
    }

    // 判断答案是否正确
    const correctAnswer = currentQuestionData.value.correctAnswer || currentQuestionData.value.answer
    isCorrect.value = userAnswer == correctAnswer || userAnswer === correctAnswer
    showResult.value = true

    if (isCorrect.value) {
      correctCount.value++
      const points = currentQuestionData.value.points || 10
      myScore.value += points
      // 播放正确音效
      playSound('correct')
    } else {
      wrongCount.value++
      // 播放错误音效
      playSound('wrong')
    }

    // 模拟对方答题
    simulateOpponentAnswer()
  } catch (error) {
    console.error('提交答案失败:', error)
    ElMessage.error('提交答案失败')
  } finally {
    submitting.value = false
  }
}

// 模拟对方答题
const simulateOpponentAnswer = () => {
  opponentAnswering.value = true
  setTimeout(() => {
    const correct = Math.random() > 0.3
    if (correct) {
      opponentScore.value += Math.floor(Math.random() * 20) + 10
    }
    opponentAnswering.value = false
  }, Math.random() * 2000 + 1000)
}

// 下一题
const nextQuestion = () => {
  if (currentQuestion.value >= totalQuestions.value) {
    endBattle()
    return
  }

  currentQuestion.value++
  loadQuestion()
}

// 加载题目
const loadQuestion = async () => {
  try {
    const res = await request.get('/pk/question', {
      params: {
        mode: mode.value,
        subject: subject.value,
        questionNum: currentQuestion.value
      }
    })
    currentQuestionData.value = res.question
    selectedOption.value = null
    textAnswer.value = ''
    showResult.value = false
  } catch (error) {
    ElMessage.error('加载题目失败')
  }
}

// 结束对战
const endBattle = async () => {
  try {
    const res = await request.post('/pk/end', {
      mode: mode.value,
      myScore: myScore.value,
      opponentScore: opponentScore.value
    })

    battleResult.value = res.result
    totalTime.value = 180 - timeLeft.value

    if (res.result.win) {
      playSound('win')
      // 庆祝动画
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      })
    } else {
      playSound('lose')
    }
  } catch (error) {
    ElMessage.error('结算失败')
  }
}

// 退出对战
const exitBattle = () => {
  ElMessageBox.confirm('确定要退出对战吗？将视为放弃比赛', '提示', {
    confirmButtonText: '确定退出',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    router.push('/pk/lobby')
  })
}

// 返回大厅
const backToLobby = () => {
  router.push('/pk/lobby')
}

// 再来一局
const playAgain = () => {
  router.push('/pk/lobby')
}

// 播放音效
const playSound = (type) => {
  const sounds = {
    correct: 'correctSound',
    wrong: 'wrongSound',
    win: 'winSound',
    lose: 'loseSound'
  }
  const soundRef = sounds[type]
  if (soundRef) {
    const audio = ref(null)
    if (audio.value) {
      audio.value.currentTime = 0
      audio.value.play().catch(() => {})
    }
  }
}

// 定时器
let timer = null

onMounted(() => {
  // 开始计时
  timer = setInterval(() => {
    timeLeft.value--
    if (timeLeft.value <= 0) {
      clearInterval(timer)
      endBattle()
    }
  }, 1000)

  // 加载第一题
  loadQuestion()

  // 获取对战信息
  loadBattleInfo()
})

onUnmounted(() => {
  if (timer) {
    clearInterval(timer)
  }
})

const loadBattleInfo = async () => {
  try {
    const res = await request.get('/pk/info')
    currentUser.value = res.currentUser
    opponent.value = res.opponent
  } catch (error) {
    console.error('Failed to load battle info:', error)
  }
}
</script>

<style scoped>
.pk-battle-arena {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding-bottom: 60px;
}

/* 顶部状态栏 */
.arena-header {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  padding: 16px 0;
  position: sticky;
  top: 0;
  z-index: 100;
}

.header-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.battle-info {
  display: flex;
  align-items: center;
  gap: 16px;
}

.mode-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.mode-text {
  font-size: 18px;
  font-weight: bold;
  color: white;
}

.timer-section {
  display: flex;
  align-items: center;
  gap: 8px;
  background: white;
  padding: 12px 20px;
  border-radius: 20px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
}

.timer-section.urgent {
  background: linear-gradient(135deg, #f56c6c 0%, #f78989 100%);
  animation: urgentPulse 1s infinite;
}

@keyframes urgentPulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.timer-icon {
  font-size: 24px;
}

.timer-value {
  font-size: 24px;
  font-weight: bold;
  color: #667eea;
}

.timer-section.urgent .timer-value {
  color: white;
}

/* 主内容 */
.arena-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
}

/* 玩家对比区域 */
.players-comparison {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: 24px;
  margin-bottom: 32px;
}

.player-panel {
  background: white;
  border-radius: 20px;
  padding: 24px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.player-header {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.player-info {
  flex: 1;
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

.player-score {
  text-align: center;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  width: 100%;
  transition: all 0.3s ease;
}

.player-score.score领先 {
  background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
  transform: scale(1.05);
}

.score-value {
  font-size: 36px;
  font-weight: bold;
  color: white;
}

.score-label {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
}

.player-stats {
  display: flex;
  justify-content: space-around;
  width: 100%;
  padding: 16px;
  background: #f5f7fa;
  border-radius: 12px;
}

.stat-item {
  text-align: center;
}

.stat-label {
  font-size: 12px;
  color: #999;
  display: block;
  margin-bottom: 4px;
}

.stat-value {
  font-size: 18px;
  font-weight: bold;
  color: #333;
}

.stat-value.correct {
  color: #67c23a;
}

.stat-value.wrong {
  color: #f56c6c;
}

.player-status {
  text-align: center;
  padding: 12px;
  background: #f5f7fa;
  border-radius: 8px;
  font-size: 14px;
  color: #666;
}

.answering-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.answering-indicator .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #67c23a;
  animation: blink 1s infinite;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

.player-pet {
  font-size: 48px;
}

.vs-divider {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.vs-text {
  font-size: 36px;
  font-weight: bold;
  color: #FFD700;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3);
  animation: vsGlow 2s infinite;
}

@keyframes vsGlow {
  0%, 100% { text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3); }
  50% { text-shadow: 0 0 20px #FFD700; }
}

.round-info {
  font-size: 14px;
  color: white;
  background: rgba(0, 0, 0, 0.3);
  padding: 8px 16px;
  border-radius: 20px;
}

/* 答题区域 */
.question-section {
  background: white;
  border-radius: 20px;
  padding: 32px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
  position: relative;
}

.question-card {
  max-width: 800px;
  margin: 0 auto;
}

.question-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.question-points {
  font-size: 18px;
  font-weight: bold;
  color: #FFD700;
}

.question-content {
  margin-bottom: 32px;
}

.question-text {
  font-size: 24px;
  font-weight: bold;
  color: #333;
  text-align: center;
  margin-bottom: 16px;
}

.question-image {
  text-align: center;
}

.question-image img {
  max-width: 100%;
  border-radius: 12px;
}

.options-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.option-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 20px;
  background: #f5f7fa;
  border: 2px solid transparent;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.option-card:hover {
  background: #e9ecef;
  transform: translateY(-2px);
}

.option-card.selected {
  border-color: #667eea;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%);
}

.option-card.correct {
  border-color: #67c23a;
  background: linear-gradient(135deg, rgba(103, 194, 58, 0.2) 0%, rgba(103, 194, 58, 0.1) 100%);
}

.option-card.wrong {
  border-color: #f56c6c;
  background: linear-gradient(135deg, rgba(245, 108, 108, 0.2) 0%, rgba(245, 108, 108, 0.1) 100%);
}

.option-label {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #667eea;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  flex-shrink: 0;
}

.option-text {
  flex: 1;
  font-size: 16px;
  color: #333;
}

.option-icon {
  font-size: 24px;
}

.input-area {
  margin-bottom: 24px;
}

.submit-section {
  text-align: center;
}

/* 答题反馈 */
.result-feedback {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: white;
  padding: 32px 48px;
  border-radius: 20px;
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.2);
  text-align: center;
  z-index: 10;
}

.result-feedback.correct {
  background: linear-gradient(135deg, #67c23a 0%, #85ce61 100%);
  color: white;
}

.result-feedback.wrong {
  background: linear-gradient(135deg, #f56c6c 0%, #f78989 100%);
  color: white;
}

.feedback-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.feedback-text {
  font-size: 24px;
  font-weight: bold;
  margin-bottom: 8px;
}

.feedback-detail {
  font-size: 16px;
  opacity: 0.9;
}

.result-enter-active,
.result-leave-active {
  transition: all 0.3s ease;
}

.result-enter-from {
  opacity: 0;
  transform: translate(-50%, -40%);
}

.result-leave-to {
  opacity: 0;
  transform: translate(-50%, -60%);
}

/* 对战结果 */
.battle-result-section {
  background: white;
  border-radius: 20px;
  padding: 48px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
}

.result-container {
  text-align: center;
}

.result-icon {
  font-size: 80px;
  margin-bottom: 24px;
}

.result-title {
  font-size: 32px;
  font-weight: bold;
  color: #333;
  margin-bottom: 24px;
}

.result-score {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  font-size: 48px;
  font-weight: bold;
  margin-bottom: 24px;
}

.my-score {
  color: #667eea;
}

.vs {
  color: #999;
}

.opponent-score {
  color: #764ba2;
}

.result-reward {
  font-size: 24px;
  color: #FFD700;
  font-weight: bold;
  margin-bottom: 32px;
}

.result-stats {
  display: flex;
  justify-content: center;
  gap: 48px;
  margin-bottom: 32px;
}

.result-stats .stat-item {
  text-align: center;
}

.result-stats .label {
  font-size: 14px;
  color: #999;
  display: block;
  margin-bottom: 8px;
}

.result-stats .value {
  font-size: 24px;
  font-weight: bold;
  color: #333;
}

.result-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
}

/* 进度条 */
.progress-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: rgba(255, 255, 255, 0.3);
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
  transition: width 0.3s ease;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .players-comparison {
    grid-template-columns: 1fr;
  }

  .vs-divider {
    order: 2;
  }

  .options-grid {
    grid-template-columns: 1fr;
  }

  .question-text {
    font-size: 18px;
  }

  .result-stats {
    flex-direction: column;
    gap: 16px;
  }
}
</style>