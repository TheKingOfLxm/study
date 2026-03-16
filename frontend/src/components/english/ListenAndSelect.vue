<template>
  <div class="listen-and-select">
    <div class="quiz-container">
      <!-- 进度指示 -->
      <div v-if="showProgress && questions.length > 1" class="quiz-progress">
        <span>第 {{ currentIndex + 1 }} / {{ questions.length }} 题</span>
        <el-progress
          :percentage="((currentIndex + 1) / questions.length) * 100"
          :show-text="false"
          color="#11998e"
        />
      </div>

      <!-- 主卡片 -->
      <div class="quiz-card">
        <!-- 播放按钮区域 -->
        <div class="audio-section">
          <el-button
            type="primary"
            :icon="isPlaying ? VideoPause : VideoPlay"
            :size="buttonSize"
            circle
            :class="['play-button', { playing: isPlaying }]"
            :disabled="loading"
            @click="playAudio"
          />
          <div class="audio-info">
            <div class="audio-text">点击播放发音</div>
            <div v-if="currentQuestion" class="word-hint">
              {{ showHint ? currentQuestion.word : '点击提示按钮查看单词' }}
            </div>
          </div>
          <el-button
            v-if="allowHint"
            type="info"
            :icon="QuestionFilled"
            size="large"
            circle
            class="hint-button"
            @click="toggleHint"
          />
        </div>

        <!-- 图片选项网格 -->
        <div class="images-grid">
          <div
            v-for="(option, index) in currentOptions"
            :key="index"
            :class="[
              'image-option',
              { selected: selectedOption === index },
              { correct: showResult && option.isCorrect },
              { wrong: showResult && selectedOption === index && !option.isCorrect }
            ]"
            @click="selectOption(index)"
          >
            <div class="image-wrapper">
              <img
                v-if="option.image && !option.emoji"
                :src="option.image"
                :alt="option.text"
                class="option-image"
                @error="handleImageError"
              />
              <div
                v-else-if="option.emoji"
                class="option-emoji"
              >
                {{ option.emoji }}
              </div>
              <div v-if="selectedOption === index" class="selection-overlay">
                <div class="selection-icon">✓</div>
              </div>
              <div v-if="showResult && option.isCorrect" class="correct-overlay">
                <div class="correct-icon">✓</div>
              </div>
              <div v-if="showResult && selectedOption === index && !option.isCorrect" class="wrong-overlay">
                <div class="wrong-icon">✗</div>
              </div>
            </div>
            <div class="option-text">{{ option.text }}</div>
          </div>
        </div>

        <!-- 操作按钮 -->
        <div class="quiz-actions">
          <el-button
            v-if="!showResult"
            type="primary"
            size="large"
            round
            :disabled="selectedOption === null"
            @click="submitAnswer"
          >
            {{ currentIndex < questions.length - 1 ? '下一题' : '提交' }}
          </el-button>
          <el-button
            v-else
            type="primary"
            size="large"
            round
            @click="nextQuestion"
          >
            {{ currentIndex < questions.length - 1 ? '继续' : '完成' }}
          </el-button>
        </div>
      </div>

      <!-- 题目导航（多题模式） -->
      <div v-if="questions.length > 1" class="question-nav">
        <div
          v-for="(question, index) in questions"
          :key="index"
          :class="[
            'nav-dot',
            { current: index === currentIndex },
            { completed: index < currentIndex },
            { correct: completedQuestions[index]?.correct },
            { wrong: completedQuestions[index]?.wrong }
          ]"
          @click="goToQuestion(index)"
        />
      </div>

      <!-- 结果弹窗 -->
      <el-dialog
        v-model="resultDialogVisible"
        title=""
        width="50%"
        class="result-dialog"
        :close-on-click-modal="false"
      >
        <div class="result-content">
          <div class="result-circle">
            <div class="result-score">{{ correctCount }}/{{ questions.length }}</div>
            <div class="result-label">正确</div>
          </div>
          <h2 class="result-title">{{ getResultMessage() }}</h2>
          <div class="result-rewards">
            <div class="reward-item">
              <span class="reward-icon">⭐</span>
              <span>+{{ totalExp }} 经验</span>
            </div>
          </div>
          <!-- 错题回顾 -->
          <div v-if="wrongQuestions.length > 0" class="wrong-review">
            <h4>错题回顾</h4>
            <div class="wrong-list">
              <div v-for="item in wrongQuestions" :key="item.index" class="wrong-item">
                <span class="wrong-word">{{ item.word }}</span>
                <span class="correct-answer">{{ item.correctAnswer }}</span>
              </div>
            </div>
          </div>
        </div>
        <template #footer>
          <el-button type="primary" size="large" round @click="retry">
            再来一次
          </el-button>
          <el-button size="large" round @click="finish">
            完成
          </el-button>
        </template>
      </el-dialog>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { VideoPlay, VideoPause, QuestionFilled } from '@element-plus/icons-vue'

const props = defineProps({
  questions: {
    type: Array,
    default: () => []
  },
  showProgress: {
    type: Boolean,
    default: true
  },
  allowHint: {
    type: Boolean,
    default: true
  },
  autoPlay: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['complete', 'answer'])

const currentIndex = ref(0)
const selectedOption = ref(null)
const showResult = ref(false)
const isPlaying = ref(false)
const loading = ref(false)
const showHint = ref(false)
const completedQuestions = ref({})
const resultDialogVisible = ref(false)
const audioElement = ref(null)

const buttonSize = computed(() => {
  return window.innerWidth < 768 ? 'large' : 'default'
})

const currentQuestion = computed(() => props.questions[currentIndex.value])

const currentOptions = computed(() => {
  if (!currentQuestion.value) return []
  return currentQuestion.value.options || []
})

const correctCount = computed(() => {
  return Object.values(completedQuestions.value).filter(r => r.correct).length
})

const wrongQuestions = computed(() => {
  return Object.entries(completedQuestions.value)
    .filter(([_, result]) => !result.correct)
    .map(([index, result]) => ({
      index: parseInt(index),
      word: props.questions[index].word,
      correctAnswer: props.questions[index].options.find(o => o.isCorrect)?.text
    }))
})

const totalExp = computed(() => {
  return correctCount.value * 10
})

// 监听题目变化
watch(currentIndex, () => {
  resetQuestion()
  if (props.autoPlay) {
    setTimeout(() => {
      playAudio()
    }, 500)
  }
})

onMounted(() => {
  if (props.autoPlay) {
    playAudio()
  }
})

const playAudio = () => {
  if (!currentQuestion.value) return

  const word = currentQuestion.value.word
  const audio = new Audio(`https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(word)}&type=1`)

  loading.value = true
  isPlaying.value = true

  audio.play()
    .then(() => {
      loading.value = false
      audio.onended = () => {
        isPlaying.value = false
      }
    })
    .catch(() => {
      loading.value = false
      isPlaying.value = false
      ElMessage.warning('播放失败，请检查网络连接')
    })
}

const toggleHint = () => {
  showHint.value = !showHint.value
}

const selectOption = (index) => {
  if (showResult.value) return
  selectedOption.value = index
}

const submitAnswer = () => {
  if (selectedOption.value === null) {
    ElMessage.warning('请选择一个选项')
    return
  }

  const option = currentOptions.value[selectedOption.value]
  const correct = option.isCorrect

  showResult.value = true
  isPlaying.value = false

  completedQuestions.value[currentIndex.value] = {
    correct,
    wrong: !correct,
    word: currentQuestion.value.word,
    selectedAnswer: option.text,
    correctAnswer: currentOptions.value.find(o => o.isCorrect)?.text
  }

  emit('answer', {
    questionIndex: currentIndex.value,
    correct,
    word: currentQuestion.value.word,
    selectedAnswer: option.text
  })

  if (correct) {
    ElMessage.success('回答正确！')
  } else {
    ElMessage.error('回答错误')
  }
}

const nextQuestion = () => {
  if (currentIndex.value < props.questions.length - 1) {
    currentIndex.value++
  } else {
    // 完成所有题目
    resultDialogVisible.value = true
    emit('complete', {
      results: completedQuestions.value,
      correctCount: correctCount.value,
      totalExp: totalExp.value
    })
  }
}

const goToQuestion = (index) => {
  if (index <= currentIndex.value || completedQuestions.value[index]) {
    currentIndex.value = index
  }
}

const resetQuestion = () => {
  selectedOption.value = null
  showResult.value = false
  isPlaying.value = false
  showHint.value = false
}

const getResultMessage = () => {
  const percentage = (correctCount.value / props.questions.length) * 100
  if (percentage === 100) return '太棒了！满分！🎉'
  if (percentage >= 80) return '很棒！继续加油！'
  if (percentage >= 60) return '不错，再接再厉！'
  return '再试一次吧！💪'
}

const retry = () => {
  resultDialogVisible.value = false
  currentIndex.value = 0
  completedQuestions.value = {}
  resetQuestion()
  if (props.autoPlay) {
    setTimeout(() => {
      playAudio()
    }, 500)
  }
}

const finish = () => {
  resultDialogVisible.value = false
  emit('finish', {
    results: completedQuestions.value,
    correctCount: correctCount.value,
    totalExp: totalExp.value
  })
}

const handleImageError = (event) => {
  // 图片加载失败时显示占位图
  event.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200"%3E%3Crect fill="%23ddd" width="200" height="200"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="16" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3E图片加载失败%3C/text%3E%3C/svg%3E'
}
</script>

<style scoped>
.listen-and-select {
  width: 100%;
  max-width: 900px;
  margin: 0 auto;
}

.quiz-container {
  padding: 20px;
}

.quiz-progress {
  background: white;
  border-radius: 12px;
  padding: 16px 20px;
  margin-bottom: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 16px;
  color: #666;
}

.quiz-card {
  background: white;
  border-radius: 24px;
  padding: 32px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  margin-bottom: 20px;
}

/* 音频区域 */
.audio-section {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  margin-bottom: 40px;
  flex-wrap: wrap;
}

.play-button {
  width: 100px;
  height: 100px;
  font-size: 40px;
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  border: none;
  transition: all 0.3s;
  box-shadow: 0 8px 24px rgba(17, 153, 142, 0.3);
}

.play-button:hover:not(:disabled) {
  transform: scale(1.1);
  box-shadow: 0 12px 32px rgba(17, 153, 142, 0.5);
}

.play-button.playing {
  animation: playingPulse 1.5s ease-in-out infinite;
}

@keyframes playingPulse {
  0%, 100% {
    box-shadow: 0 8px 24px rgba(17, 153, 142, 0.3);
    transform: scale(1);
  }
  50% {
    box-shadow: 0 12px 40px rgba(17, 153, 142, 0.6);
    transform: scale(1.05);
  }
}

.audio-info {
  flex: 1;
  text-align: center;
  min-width: 200px;
}

.audio-text {
  font-size: 18px;
  color: #333;
  margin-bottom: 8px;
}

.word-hint {
  font-size: 24px;
  font-weight: bold;
  color: #11998e;
  min-height: 32px;
}

.hint-button {
  background: #f0f9ff;
  border-color: #11998e;
  color: #11998e;
}

.hint-button:hover {
  background: #e0f2f1;
  border-color: #0d7a6e;
}

/* 图片网格 */
.images-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24px;
  margin-bottom: 30px;
}

.image-option {
  cursor: pointer;
  transition: all 0.3s;
  border-radius: 16px;
  overflow: hidden;
  border: 4px solid transparent;
}

.image-option:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.image-option.selected {
  border-color: #11998e;
  box-shadow: 0 8px 24px rgba(17, 153, 142, 0.4);
}

.image-option.correct {
  border-color: #67c23a;
  box-shadow: 0 8px 24px rgba(103, 194, 58, 0.4);
  animation: correctPulse 0.6s;
}

.image-option.wrong {
  border-color: #f56c6c;
  box-shadow: 0 8px 24px rgba(245, 108, 108, 0.4);
  animation: wrongShake 0.6s;
}

.image-wrapper {
  position: relative;
  width: 100%;
  padding-top: 75%;
  background: #f5f5f5;
  border-radius: 12px;
  overflow: hidden;
}

.option-image {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s;
}

.option-emoji {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 80px;
  line-height: 1;
  transition: transform 0.3s;
}

.image-option:hover .option-image,
.image-option:hover .option-emoji {
  transform: scale(1.05);
}

.selection-overlay,
.correct-overlay,
.wrong-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(17, 153, 142, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  animation: overlayFadeIn 0.3s;
}

.correct-overlay {
  background: rgba(103, 194, 58, 0.3);
}

.wrong-overlay {
  background: rgba(245, 108, 108, 0.3);
}

.selection-icon,
.correct-icon,
.wrong-icon {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  font-weight: bold;
}

.selection-icon {
  color: #11998e;
}

.correct-icon {
  color: #67c23a;
}

.wrong-icon {
  color: #f56c6c;
}

.option-text {
  text-align: center;
  padding: 12px;
  font-size: 16px;
  color: #333;
  font-weight: 500;
  background: #f9f9f9;
}

/* 操作按钮 */
.quiz-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
}

/* 题目导航 */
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
  background: #11998e;
  color: white;
  font-weight: bold;
  transform: scale(1.2);
}

.nav-dot.completed {
  background: #ddd;
}

.nav-dot.correct {
  background: #67c23a;
  color: white;
}

.nav-dot.wrong {
  background: #f56c6c;
  color: white;
}

/* 结果弹窗 */
.result-content {
  text-align: center;
  padding: 20px;
}

.result-circle {
  width: 160px;
  height: 160px;
  border-radius: 50%;
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  margin: 0 auto 24px;
  box-shadow: 0 8px 32px rgba(17, 153, 142, 0.4);
}

.result-score {
  font-size: 48px;
  font-weight: bold;
  color: white;
}

.result-label {
  color: rgba(255, 255, 255, 0.9);
  font-size: 16px;
}

.result-title {
  font-size: 28px;
  color: #333;
  margin: 0 0 30px 0;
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

.reward-icon {
  font-size: 20px;
  margin-right: 8px;
}

/* 错题回顾 */
.wrong-review {
  margin-top: 30px;
  text-align: left;
}

.wrong-review h4 {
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
  justify-content: space-between;
  padding: 12px;
  background: #fef0f0;
  border-radius: 8px;
}

.wrong-word {
  font-size: 18px;
  font-weight: bold;
  color: #333;
}

.correct-answer {
  color: #67c23a;
  font-weight: bold;
}

/* 动画 */
@keyframes correctPulse {
  0%, 100% { transform: translateY(-4px); }
  50% { transform: translateY(-8px); }
}

@keyframes wrongShake {
  0%, 100% { transform: translateY(-4px); }
  25% { transform: translateY(-4px) translateX(-10px); }
  75% { transform: translateY(-4px) translateX(10px); }
}

@keyframes overlayFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@media (max-width: 768px) {
  .quiz-card {
    padding: 20px;
  }

  .play-button {
    width: 80px;
    height: 80px;
    font-size: 32px;
  }

  .images-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .audio-info {
    min-width: 150px;
  }

  .word-hint {
    font-size: 20px;
  }

  .result-circle {
    width: 130px;
    height: 130px;
  }

  .result-score {
    font-size: 40px;
  }
}
</style>
