<template>
  <div class="fill-in-blank-quiz">
    <div class="quiz-container">
      <!-- 进度指示 -->
      <div v-if="showProgress" class="quiz-progress">
        <span>第 {{ currentIndex + 1 }} / {{ questions.length }} 题</span>
        <el-progress
          :percentage="((currentIndex + 1) / questions.length) * 100"
          :show-text="false"
          color="#667eea"
        />
      </div>

      <!-- 题目卡片 -->
      <div class="question-card">
        <div v-if="currentQuestion" class="question-content">
          <!-- 输入模式 -->
          <div v-if="currentQuestion.mode === 'input'" class="input-mode">
            <div class="sentence-with-blanks">
              <template v-for="(part, index) in getSentenceParts()" :key="index">
                <span v-if="part.type === 'text'" class="text-part">{{ part.content }}</span>
                <el-input
                  v-else
                  v-model="answers[part.blankIndex]"
                  size="large"
                  class="blank-input"
                  :class="{ correct: showResult && part.correct, wrong: showResult && !part.correct }"
                  :disabled="showResult"
                  @keyup.enter="submitAnswer"
                />
              </template>
            </div>
          </div>

          <!-- 选项模式 -->
          <div v-else class="choice-mode">
            <div class="question-text">{{ currentQuestion.question }}</div>
            <div class="blanks-preview">
              <span
                v-for="(blank, index) in currentQuestion.blanks"
                :key="index"
                class="blank-slot"
                :class="{ filled: answers[index] }"
              >
                {{ answers[index] || '____' }}
              </span>
            </div>
            <div class="choices-grid">
              <div
                v-for="(choice, index) in currentQuestion.choices"
                :key="index"
                :class="[
                  'choice-item',
                  { selected: selectedChoice === index },
                  { correct: showResult && isCorrectChoice(choice) },
                  { wrong: showResult && selectedChoice === index && !isCorrectChoice(choice) }
                ]"
                @click="selectChoice(choice, index)"
              >
                {{ choice }}
              </div>
            </div>
          </div>
        </div>

        <!-- 结果反馈 -->
        <transition name="result-fade">
          <div v-if="showResult" class="result-feedback">
            <div v-if="isAllCorrect" class="feedback-correct">
              <div class="feedback-icon">✓</div>
              <div class="feedback-text">回答正确！</div>
            </div>
            <div v-else class="feedback-wrong">
              <div class="feedback-icon">✗</div>
              <div class="feedback-text">
                正确答案：{{ getCorrectAnswerText() }}
              </div>
            </div>
          </div>
        </transition>

        <!-- 操作按钮 -->
        <div class="quiz-actions">
          <el-button
            v-if="!showResult"
            type="primary"
            size="large"
            round
            :disabled="!canSubmit"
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

      <!-- 题目导航（仅多题模式显示） -->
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
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'

const props = defineProps({
  questions: {
    type: Array,
    default: () => []
  },
  showProgress: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['complete', 'answer'])

const currentIndex = ref(0)
const answers = ref([])
const selectedChoice = ref(null)
const showResult = ref(false)
const completedQuestions = ref({})

const currentQuestion = computed(() => props.questions[currentIndex.value])

const canSubmit = computed(() => {
  if (!currentQuestion.value) return false
  if (currentQuestion.value.mode === 'input') {
    return answers.value.every(a => a && a.trim())
  } else {
    return selectedChoice.value !== null
  }
})

const isAllCorrect = computed(() => {
  if (!currentQuestion.value) return false
  if (currentQuestion.value.mode === 'input') {
    return answers.value.every((answer, index) => {
      return answer.trim() === currentQuestion.value.answers[index]
    })
  } else {
    return isCorrectChoice(selectedChoice.value)
  }
})

// 监听题目变化，重置状态
watch(currentIndex, () => {
  resetQuestion()
})

const getSentenceParts = () => {
  if (!currentQuestion.value || !currentQuestion.value.sentence) return []

  const parts = []
  let blankIndex = 0
  const regex = /___/g
  let lastIndex = 0
  let match

  while ((match = regex.exec(currentQuestion.value.sentence)) !== null) {
    if (match.index > lastIndex) {
      parts.push({
        type: 'text',
        content: currentQuestion.value.sentence.substring(lastIndex, match.index)
      })
    }
    parts.push({
      type: 'blank',
      blankIndex: blankIndex++
    })
    lastIndex = match.index + 3
  }

  if (lastIndex < currentQuestion.value.sentence.length) {
    parts.push({
      type: 'text',
      content: currentQuestion.value.sentence.substring(lastIndex)
    })
  }

  // 初始化答案数组
  if (answers.value.length !== blankIndex) {
    answers.value = new Array(blankIndex).fill('')
  }

  return parts
}

const selectChoice = (choice, index) => {
  if (showResult.value) return
  selectedChoice.value = index
  answers.value = [choice]
}

const isCorrectChoice = (choice) => {
  if (!currentQuestion.value) return false
  return currentQuestion.value.answers.includes(choice)
}

const submitAnswer = () => {
  if (!canSubmit.value) {
    ElMessage.warning('请先完成填空')
    return
  }

  showResult.value = true
  const correct = isAllCorrect.value

  // 记录完成状态
  completedQuestions.value[currentIndex.value] = {
    correct,
    wrong: !correct
  }

  // 触发答案事件
  emit('answer', {
    questionIndex: currentIndex.value,
    answer: answers.value,
    correct
  })
}

const nextQuestion = () => {
  if (currentIndex.value < props.questions.length - 1) {
    currentIndex.value++
  } else {
    // 完成所有题目
    emit('complete', {
      results: completedQuestions.value
    })
  }
}

const goToQuestion = (index) => {
  if (index <= currentIndex.value || completedQuestions.value[index]) {
    currentIndex.value = index
  }
}

const resetQuestion = () => {
  answers.value = []
  selectedChoice.value = null
  showResult.value = false
}

const getCorrectAnswerText = () => {
  if (!currentQuestion.value) return ''
  if (currentQuestion.value.mode === 'input') {
    return currentQuestion.value.answers.join('、')
  } else {
    return currentQuestion.value.answers[0]
  }
}
</script>

<style scoped>
.fill-in-blank-quiz {
  width: 100%;
  max-width: 800px;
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

.question-card {
  background: white;
  border-radius: 20px;
  padding: 32px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  margin-bottom: 20px;
  min-height: 300px;
  position: relative;
}

.question-content {
  margin-bottom: 30px;
}

/* 输入模式 */
.input-mode {
  padding: 20px 0;
}

.sentence-with-blanks {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 20px;
  line-height: 2;
  color: #333;
}

.text-part {
  color: #333;
}

.blank-input {
  width: 120px !important;
  margin: 0 4px;
}

.blank-input :deep(.el-input__inner) {
  font-size: 18px;
  text-align: center;
  border-bottom: 2px solid #ddd;
  border-top: none;
  border-left: none;
  border-right: none;
  border-radius: 0;
  padding: 8px;
  font-weight: bold;
}

.blank-input.correct :deep(.el-input__inner) {
  border-bottom-color: #67c23a;
  background-color: #f0f9ff;
  animation: correctPulse 0.5s;
}

.blank-input.wrong :deep(.el-input__inner) {
  border-bottom-color: #f56c6c;
  background-color: #fef0f0;
  animation: wrongShake 0.5s;
}

/* 选项模式 */
.choice-mode {
  text-align: center;
}

.question-text {
  font-size: 20px;
  color: #333;
  margin-bottom: 24px;
  line-height: 1.8;
}

.blanks-preview {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-bottom: 30px;
  flex-wrap: wrap;
}

.blank-slot {
  display: inline-block;
  min-width: 80px;
  padding: 8px 16px;
  border-bottom: 3px solid #667eea;
  font-size: 18px;
  font-weight: bold;
  color: #333;
  text-align: center;
}

.blank-slot.filled {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-radius: 8px;
  border: none;
  animation: slotFill 0.3s;
}

.choices-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 16px;
  margin-top: 30px;
}

.choice-item {
  padding: 16px;
  background: #f5f5f5;
  border: 2px solid transparent;
  border-radius: 12px;
  text-align: center;
  font-size: 18px;
  cursor: pointer;
  transition: all 0.3s;
  color: #333;
}

.choice-item:hover {
  background: #e8eaf6;
  transform: translateY(-2px);
}

.choice-item.selected {
  border-color: #667eea;
  background: #e8eaf6;
  color: #667eea;
  font-weight: bold;
}

.choice-item.correct {
  border-color: #67c23a;
  background: #f0f9ff;
  color: #67c23a;
  animation: correctPulse 0.5s;
}

.choice-item.wrong {
  border-color: #f56c6c;
  background: #fef0f0;
  color: #f56c6c;
  animation: wrongShake 0.5s;
}

/* 结果反馈 */
.result-feedback {
  text-align: center;
  padding: 20px;
  margin-top: 20px;
  border-radius: 12px;
}

.feedback-correct {
  background: #f0f9ff;
  border: 2px solid #67c23a;
}

.feedback-wrong {
  background: #fef0f0;
  border: 2px solid #f56c6c;
}

.feedback-icon {
  font-size: 48px;
  margin-bottom: 10px;
}

.feedback-correct .feedback-icon {
  color: #67c23a;
}

.feedback-wrong .feedback-icon {
  color: #f56c6c;
}

.feedback-text {
  font-size: 18px;
  font-weight: bold;
}

.feedback-correct .feedback-text {
  color: #67c23a;
}

.feedback-wrong .feedback-text {
  color: #f56c6c;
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
  background: #667eea;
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

/* 动画 */
@keyframes correctPulse {
  0% { transform: scale(1); }
  50% { transform: scale(1.05); }
  100% { transform: scale(1); }
}

@keyframes wrongShake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-10px); }
  75% { transform: translateX(10px); }
}

@keyframes slotFill {
  from {
    opacity: 0;
    transform: scale(0.8);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.result-fade-enter-active,
.result-fade-leave-active {
  transition: all 0.3s;
}

.result-fade-enter-from,
.result-fade-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}

@media (max-width: 768px) {
  .question-card {
    padding: 20px;
  }

  .sentence-with-blanks {
    font-size: 16px;
  }

  .blank-input {
    width: 80px !important;
  }

  .blank-input :deep(.el-input__inner) {
    font-size: 16px;
  }

  .choices-grid {
    grid-template-columns: 1fr;
  }

  .question-text {
    font-size: 16px;
  }
}
</style>
