<template>
  <div :class="['ai-question-card', { answered: isAnswered, correct: isCorrect, wrong: isWrong }]">
    <!-- AI Badge -->
    <div class="ai-badge">
      <div class="ai-icon">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M15.23 2.5L21.5 8.77L8.77 21.5L2.5 15.23L15.23 2.5Z" fill="currentColor"/>
          <circle cx="6" cy="18" r="1.5" fill="white"/>
          <circle cx="9" cy="15" r="1" fill="white"/>
        </svg>
      </div>
      <span>AI定制</span>
    </div>

    <!-- Question Meta -->
    <div class="question-meta">
      <el-tag v-if="question.difficulty" :type="getDifficultyType(question.difficulty)" size="small">
        {{ getDifficultyText(question.difficulty) }}
      </el-tag>
      <el-tag v-if="question.knowledgePoint" type="info" size="small">
        {{ question.knowledgePoint }}
      </el-tag>
      <el-tag v-if="question.type" type="warning" size="small">
        {{ getTypeText(question.type) }}
      </el-tag>
    </div>

    <!-- Question Content -->
    <div class="question-content">
      <div class="question-text">{{ question.question }}</div>

      <!-- Choice Questions -->
      <div v-if="question.type === 'choice'" class="choices-container">
        <div
          v-for="(option, index) in question.options"
          :key="index"
          :class="['choice-option', {
            selected: selectedAnswer === index,
            correct: isAnswered && index === question.answer,
            wrong: isAnswered && selectedAnswer === index && index !== question.answer
          }]"
          @click="selectChoice(index)"
        >
          <span class="choice-label">{{ String.fromCharCode(65 + index) }}</span>
          <span class="choice-text">{{ option }}</span>
          <span v-if="isAnswered && index === question.answer" class="choice-icon correct">✓</span>
          <span v-else-if="isAnswered && selectedAnswer === index && index !== question.answer" class="choice-icon wrong">✗</span>
        </div>
      </div>

      <!-- Fill-in Questions -->
      <div v-else-if="question.type === 'fill'" class="fill-container">
        <el-input
          v-model="fillAnswer"
          type="text"
          placeholder="请输入答案"
          size="large"
          :disabled="isAnswered"
          @keyup.enter="submitAnswer"
        />
      </div>

      <!-- Text Questions -->
      <div v-else-if="question.type === 'text'" class="text-container">
        <el-input
          v-model="textAnswer"
          type="textarea"
          :rows="4"
          placeholder="请输入你的答案..."
          :disabled="isAnswered"
        />
      </div>

      <!-- Calculation Questions -->
      <div v-else-if="question.type === 'calculation'" class="calculation-container">
        <div class="calculation-display">
          <span class="calc-number">{{ question.num1 }}</span>
          <span class="calc-operator">{{ getOperatorSymbol(question.operation) }}</span>
          <span class="calc-number">{{ question.num2 }}</span>
          <span class="calc-equals">=</span>
          <el-input
            v-model="calcAnswer"
            type="number"
            size="large"
            class="calc-input"
            placeholder="?"
            :disabled="isAnswered"
            @keyup.enter="submitAnswer"
          />
        </div>
      </div>
    </div>

    <!-- AI Hint (Shown when requested) -->
    <div v-if="showHint && question.aiHint" class="ai-hint">
      <div class="hint-header">
        <span class="hint-icon">💡</span>
        <span>AI 提示</span>
      </div>
      <div class="hint-content">{{ question.aiHint }}</div>
    </div>

    <!-- AI Explanation (Shown after answering) -->
    <div v-if="isAnswered && question.explanation" class="ai-explanation">
      <div class="explanation-header">
        <span class="explanation-icon">📚</span>
        <span>AI 解析</span>
      </div>
      <div class="explanation-content">{{ question.explanation }}</div>
    </div>

    <!-- Feedback Animation -->
    <transition name="feedback">
      <div v-if="showFeedback" class="feedback-overlay">
        <div :class="['feedback-content', isCorrect ? 'correct' : 'wrong']">
          <div class="feedback-icon">{{ isCorrect ? '🎉' : '💪' }}</div>
          <div class="feedback-text">{{ feedbackText }}</div>
        </div>
      </div>
    </transition>

    <!-- Action Buttons -->
    <div class="action-buttons">
      <el-button
        v-if="!isAnswered && question.aiHint"
        type="info"
        plain
        round
        size="large"
        @click="toggleHint"
      >
        {{ showHint ? '隐藏提示' : 'AI 提示' }}
      </el-button>

      <el-button
        v-if="!isAnswered"
        type="primary"
        round
        size="large"
        :disabled="!canSubmit"
        @click="submitAnswer"
      >
        提交答案
      </el-button>

      <el-button
        v-if="isAnswered && isWrong && question.similarPractice"
        type="warning"
        plain
        round
        size="large"
        @click="practiceSimilar"
      >
        练习相似题目
      </el-button>

      <el-button
        v-if="isAnswered"
        type="success"
        plain
        round
        size="large"
        @click="nextQuestion"
      >
        下一题
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  question: {
    type: Object,
    required: true
  },
  questionNumber: {
    type: Number,
    default: 1
  }
})

const emit = defineEmits(['submit', 'next', 'hint', 'practice'])

const selectedAnswer = ref(null)
const fillAnswer = ref('')
const textAnswer = ref('')
const calcAnswer = ref('')
const isAnswered = ref(false)
const isCorrect = ref(false)
const isWrong = ref(false)
const showHint = ref(false)
const showFeedback = ref(false)
const feedbackText = ref('')

const canSubmit = computed(() => {
  if (isAnswered.value) return false

  switch (props.question.type) {
    case 'choice':
      return selectedAnswer.value !== null
    case 'fill':
      return fillAnswer.value.trim() !== ''
    case 'text':
      return textAnswer.value.trim() !== ''
    case 'calculation':
      return calcAnswer.value !== ''
    default:
      return false
  }
})

const getDifficultyType = (level) => {
  const map = { 1: 'success', 2: 'warning', 3: 'danger' }
  return map[level] || 'info'
}

const getDifficultyText = (level) => {
  const map = { 1: '简单', 2: '中等', 3: '困难' }
  return map[level] || '简单'
}

const getTypeText = (type) => {
  const map = {
    choice: '选择题',
    fill: '填空题',
    text: '问答题',
    calculation: '计算题'
  }
  return map[type] || '题目'
}

const getOperatorSymbol = (op) => {
  const map = { '+': '+', '-': '-', '*': '×', '/': '÷' }
  return map[op] || op
}

const selectChoice = (index) => {
  if (isAnswered.value) return
  selectedAnswer.value = index
}

const toggleHint = () => {
  showHint.value = !showHint.value
  if (showHint.value) {
    emit('hint', props.question)
  }
}

const submitAnswer = () => {
  if (!canSubmit.value) return

  let userAnswer = null
  switch (props.question.type) {
    case 'choice':
      userAnswer = selectedAnswer.value
      break
    case 'fill':
      userAnswer = fillAnswer.value.trim()
      break
    case 'text':
      userAnswer = textAnswer.value.trim()
      break
    case 'calculation':
      userAnswer = parseInt(calcAnswer.value)
      break
  }

  // Check correctness
  let correct = false
  if (props.question.type === 'choice') {
    correct = userAnswer === props.question.answer
  } else if (props.question.type === 'calculation') {
    correct = userAnswer === props.question.answer
  } else {
    // For fill and text, backend will check
    correct = null // Will be determined by backend
  }

  isAnswered.value = true
  isCorrect.value = correct === true
  isWrong.value = correct === false

  // Show feedback
  showFeedback.value = true
  if (isCorrect.value) {
    const encouragements = [
      '太棒了！答对了！',
      '正确！你真聪明！',
      '厉害！继续保持！',
      '完美！'
    ]
    feedbackText.value = encouragements[Math.floor(Math.random() * encouragements.length)]
  } else if (isWrong.value) {
    feedbackText.value = '再想想看，看AI解析帮你理解'
  } else {
    feedbackText.value = '答案已提交'
  }

  setTimeout(() => {
    showFeedback.value = false
  }, 2000)

  emit('submit', {
    questionId: props.question.id,
    userAnswer,
    isCorrect: correct
  })
}

const nextQuestion = () => {
  emit('next')
}

const practiceSimilar = () => {
  emit('practice', props.question)
}

// Reset for next question
const reset = () => {
  selectedAnswer.value = null
  fillAnswer.value = ''
  textAnswer.value = ''
  calcAnswer.value = ''
  isAnswered.value = false
  isCorrect.value = false
  isWrong.value = false
  showHint.value = false
  showFeedback.value = false
}

defineExpose({
  reset
})
</script>

<style scoped>
.ai-question-card {
  background: white;
  border-radius: 24px;
  padding: 32px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  position: relative;
  overflow: hidden;
  transition: all 0.3s;
}

.ai-question-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
}

.ai-question-card.answered.correct {
  border: 2px solid #67c23a;
}

.ai-question-card.answered.wrong {
  border: 2px solid #f56c6c;
  animation: shake 0.5s;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-10px); }
  75% { transform: translateX(10px); }
}

/* AI Badge */
.ai-badge {
  position: absolute;
  top: 20px;
  right: 20px;
  display: flex;
  align-items: center;
  gap: 8px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: bold;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.ai-icon {
  width: 20px;
  height: 20px;
  animation: sparkle 2s ease-in-out infinite;
}

@keyframes sparkle {
  0%, 100% { transform: scale(1) rotate(0deg); }
  50% { transform: scale(1.1) rotate(10deg); }
}

/* Question Meta */
.question-meta {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

/* Question Content */
.question-content {
  margin-bottom: 24px;
}

.question-text {
  font-size: 20px;
  line-height: 1.8;
  color: #333;
  margin-bottom: 24px;
  font-weight: 500;
}

/* Choices */
.choices-container {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

.choice-option {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  background: #f5f7fa;
  border: 2px solid transparent;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.choice-option:hover {
  background: #e8f4ff;
  border-color: #667eea;
}

.choice-option.selected {
  background: #e8f4ff;
  border-color: #667eea;
}

.choice-option.correct {
  background: #f0f9ff;
  border-color: #67c23a;
}

.choice-option.wrong {
  background: #fef0f0;
  border-color: #f56c6c;
}

.choice-label {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #667eea;
  color: white;
  border-radius: 50%;
  font-weight: bold;
  flex-shrink: 0;
}

.choice-option.correct .choice-label {
  background: #67c23a;
}

.choice-option.wrong .choice-label {
  background: #f56c6c;
}

.choice-text {
  flex: 1;
  font-size: 16px;
  color: #333;
}

.choice-icon {
  font-size: 24px;
  font-weight: bold;
}

.choice-icon.correct {
  color: #67c23a;
}

.choice-icon.wrong {
  color: #f56c6c;
}

/* Fill Input */
.fill-container {
  max-width: 400px;
}

/* Calculation Display */
.calculation-container {
  display: flex;
  justify-content: center;
  padding: 20px 0;
}

.calculation-display {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 36px;
  font-weight: bold;
}

.calc-number {
  color: #333;
}

.calc-operator,
.calc-equals {
  color: #667eea;
}

.calc-input {
  width: 120px !important;
}

.calc-input :deep(.el-input__inner) {
  font-size: 36px !important;
  text-align: center;
  font-weight: bold;
  height: 50px;
}

/* AI Hint */
.ai-hint {
  background: linear-gradient(135deg, #fff9e6 0%, #fff3cd 100%);
  border-left: 4px solid #ffc107;
  border-radius: 12px;
  padding: 16px 20px;
  margin-bottom: 20px;
}

.hint-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: bold;
  color: #d48806;
  margin-bottom: 8px;
}

.hint-icon {
  font-size: 20px;
}

.hint-content {
  color: #856404;
  line-height: 1.6;
}

/* AI Explanation */
.ai-explanation {
  background: linear-gradient(135deg, #e8f4ff 0%, #d6e9ff 100%);
  border-left: 4px solid #667eea;
  border-radius: 12px;
  padding: 16px 20px;
  margin-bottom: 20px;
}

.explanation-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: bold;
  color: #667eea;
  margin-bottom: 8px;
}

.explanation-icon {
  font-size: 20px;
}

.explanation-content {
  color: #0c5460;
  line-height: 1.6;
}

/* Feedback Overlay */
.feedback-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.95);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 24px;
  z-index: 10;
}

.feedback-content {
  text-align: center;
  animation: feedbackPop 0.5s ease-out;
}

@keyframes feedbackPop {
  0% {
    transform: scale(0.5);
    opacity: 0;
  }
  50% {
    transform: scale(1.1);
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

.feedback-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.feedback-text {
  font-size: 24px;
  font-weight: bold;
}

.feedback-content.correct .feedback-text {
  color: #67c23a;
}

.feedback-content.wrong .feedback-text {
  color: #f56c6c;
}

/* Action Buttons */
.action-buttons {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
}

/* Transitions */
.feedback-enter-active,
.feedback-leave-active {
  transition: opacity 0.3s;
}

.feedback-enter-from,
.feedback-leave-to {
  opacity: 0;
}
</style>
