<template>
  <div class="vertical-calculation">
    <div class="calculation-container">
      <!-- 模式切换 -->
      <div v-if="showModeSelector" class="mode-selector">
        <el-radio-group v-model="displayMode" size="large">
          <el-radio-button value="step">逐步显示</el-radio-button>
          <el-radio-button value="complete">完整显示</el-radio-button>
          <el-radio-button value="practice">练习模式</el-radio-button>
        </el-radio-group>
      </div>

      <!-- 计算题展示区 -->
      <div class="calculation-display">
        <div class="vertical-layout">
          <!-- 第一个数 -->
          <div class="number-row first-number">
            <span class="number-text">{{ problem.num1 }}</span>
            <span v-if="problem.operation === '-' || problem.operation === '/'" class="operator-sign">
              {{ getOperatorSymbol(problem.operation) }}
            </span>
          </div>

          <!-- 第二个数 -->
          <div class="number-row second-number">
            <span class="operator-sign">{{ getOperatorSymbol(problem.operation) }}</span>
            <span class="number-text">{{ problem.num2 }}</span>
            <span class="underline"></span>
          </div>

          <!-- 进位/退位标记 -->
          <div v-if="showCarryMarks && (problem.operation === '+' || problem.operation === '-')" class="carry-marks">
            <div
              v-for="(mark, index) in carryMarks"
              :key="'carry-' + index"
              :class="['carry-mark', mark.type]"
              :style="{ left: mark.position + '%' }"
            >
              {{ mark.value }}
            </div>
          </div>

          <!-- 中间步骤（逐步显示模式） -->
          <transition-group name="step-appear" tag="div" class="intermediate-steps">
            <div
              v-for="(step, index) in displayedSteps"
              :key="'step-' + index"
              :class="['step-row', { highlighted: step.highlighted }]"
            >
              <span class="step-text">{{ step.text }}</span>
            </div>
          </transition-group>

          <!-- 结果行 -->
          <div class="number-row result-row">
            <span class="number-text result-text" :class="{ placeholder: displayMode === 'practice' && !showAnswer }">
              {{ displayMode === 'practice' && !showAnswer ? '' : problem.answer }}
            </span>
            <span class="underline double"></span>
          </div>

          <!-- 练习模式输入 -->
          <div v-if="displayMode === 'practice' && !showAnswer" class="practice-input-row">
            <el-input
              v-model="userAnswer"
              type="number"
              size="large"
              class="practice-input"
              placeholder="输入答案"
              @keyup.enter="checkAnswer"
            />
          </div>

          <!-- 结果反馈 -->
          <transition name="result-fade">
            <div v-if="showResultFeedback" class="result-feedback">
              <div v-if="isAnswerCorrect" class="feedback-correct">
                <div class="feedback-icon">✓</div>
                <div class="feedback-text">正确！</div>
              </div>
              <div v-else class="feedback-wrong">
                <div class="feedback-icon">✗</div>
                <div class="feedback-text">答案：{{ problem.answer }}</div>
              </div>
            </div>
          </transition>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div class="calculation-actions">
        <template v-if="displayMode === 'step' && !showAllSteps">
          <el-button type="primary" round @click="showNextStep">
            下一步
          </el-button>
        </template>
        <template v-else-if="displayMode === 'practice' && !showAnswer">
          <el-button type="primary" round :disabled="!userAnswer" @click="checkAnswer">
            提交答案
          </el-button>
          <el-button round @click="showAnswer = true; userAnswer = problem.answer">
            显示答案
          </el-button>
        </template>
        <template v-else>
          <el-button type="success" round @click="nextProblem">
            下一题
          </el-button>
          <el-button round @click="reset">
            重置
          </el-button>
        </template>
      </div>

      <!-- 说明文字 -->
      <div v-if="explanation" class="explanation-box">
        <div class="explanation-title">解题说明</div>
        <div class="explanation-text">{{ explanation }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const props = defineProps({
  problem: {
    type: Object,
    required: true,
    default: () => ({
      num1: 0,
      num2: 0,
      operation: '+',
      answer: 0
    })
  },
  showModeSelector: {
    type: Boolean,
    default: true
  },
  autoPlay: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['complete', 'next'])

const displayMode = ref('step')
const showAnswer = ref(false)
const userAnswer = ref('')
const showResultFeedback = ref(false)
const currentStep = ref(0)
const showAllSteps = ref(false)
const displayedSteps = ref([])
const carryMarks = ref([])
const showCarryMarks = ref(false)
const explanation = ref('')

const isAnswerCorrect = computed(() => {
  return parseInt(userAnswer.value) === props.problem.answer
})

// 监听问题变化，重置状态
watch(() => props.problem, () => {
  reset()
}, { deep: true })

// 监听显示模式变化
watch(displayMode, () => {
  reset()
})

onMounted(() => {
  if (props.autoPlay && displayMode.value === 'step') {
    startAutoPlay()
  } else if (displayMode.value === 'step') {
    showNextStep()
  } else if (displayMode.value === 'complete') {
    showAllComplete()
  }
})

const getOperatorSymbol = (op) => {
  const map = { '+': '+', '-': '-', '*': '×', '/': '÷' }
  return map[op] || op
}

const showNextStep = () => {
  const steps = generateSteps()
  if (currentStep.value < steps.length) {
    displayedSteps.value.push(steps[currentStep.value])

    // 添加进位标记
    if ((props.problem.operation === '+' || props.problem.operation === '-') && currentStep.value === 0) {
      generateCarryMarks()
      showCarryMarks.value = true
    }

    currentStep.value++

    if (currentStep.value >= steps.length) {
      showAllSteps.value = true
      explanation.value = generateExplanation()
    }
  }
}

const generateSteps = () => {
  const steps = []
  const { num1, num2, operation } = props.problem

  if (operation === '+') {
    // 加法步骤
    const n1 = num1.toString().split('').reverse()
    const n2 = num2.toString().split('').reverse()

    for (let i = 0; i < Math.max(n1.length, n2.length); i++) {
      const digit1 = parseInt(n1[i] || 0)
      const digit2 = parseInt(n2[i] || 0)
      const sum = digit1 + digit2
      steps.push({
        text: `${digit1} + ${digit2} = ${sum}`,
        highlighted: i === 0
      })
    }
  } else if (operation === '-') {
    // 减法步骤
    const n1 = num1.toString().split('').reverse()
    const n2 = num2.toString().split('').reverse()

    for (let i = 0; i < n1.length; i++) {
      const digit1 = parseInt(n1[i] || 0)
      const digit2 = parseInt(n2[i] || 0)
      let diff = digit1 - digit2
      let borrowed = false

      if (diff < 0) {
        diff += 10
        borrowed = true
      }

      steps.push({
        text: borrowed ? `${digit1 + 10} - ${digit2} = ${diff}` : `${digit1} - ${digit2} = ${diff}`,
        highlighted: i === 0
      })
    }
  } else if (operation === '*') {
    // 乘法步骤
    const multiplier = num2.toString().split('').reverse()
    for (let i = 0; i < multiplier.length; i++) {
      const digit = parseInt(multiplier[i])
      const product = num1 * digit
      steps.push({
        text: `${num1} × ${digit} = ${product}`,
        highlighted: i === 0
      })
    }
  } else if (operation === '/') {
    // 除法步骤
    let dividend = num1
    const divisor = num2
    let quotient = 0
    let remainder = dividend

    while (remainder >= divisor) {
      remainder -= divisor
      quotient++
    }

    steps.push({
      text: `${num1} ÷ ${num2} = ${quotient} ... ${remainder}`,
      highlighted: true
    })
  }

  return steps
}

const generateCarryMarks = () => {
  carryMarks.value = []
  const { num1, num2, operation } = props.problem

  if (operation === '+') {
    const n1 = num1.toString().split('').reverse()
    const n2 = num2.toString().split('').reverse()
    let carry = 0

    for (let i = 0; i < Math.max(n1.length, n2.length); i++) {
      const digit1 = parseInt(n1[i] || 0)
      const digit2 = parseInt(n2[i] || 0)
      const sum = digit1 + digit2 + carry

      if (sum >= 10) {
        carryMarks.value.push({
          value: '1',
          position: 20 - i * 20,
          type: 'carry'
        })
        carry = 1
      } else {
        carry = 0
      }
    }
  } else if (operation === '-') {
    const n1 = num1.toString().split('').reverse()
    const n2 = num2.toString().split('').reverse()

    for (let i = 0; i < n1.length; i++) {
      const digit1 = parseInt(n1[i] || 0)
      const digit2 = parseInt(n2[i] || 0)

      if (digit1 < digit2) {
        carryMarks.value.push({
          value: '↰',
          position: 20 - i * 20,
          type: 'borrow'
        })
      }
    }
  }
}

const showAllComplete = () => {
  const steps = generateSteps()
  displayedSteps.value = steps
  showAllSteps.value = true
  generateCarryMarks()
  showCarryMarks.value = true
  explanation.value = generateExplanation()
}

const generateExplanation = () => {
  const { num1, num2, operation, answer } = props.problem
  const operator = getOperatorSymbol(operation)

  if (operation === '+') {
    return `${num1} ${operator} ${num2} = ${answer}\n从个位开始逐位相加，注意进位。`
  } else if (operation === '-') {
    return `${num1} ${operator} ${num2} = ${answer}\n从个位开始逐位相减，不够减时向前一位借位。`
  } else if (operation === '*') {
    return `${num1} ${operator} ${num2} = ${answer}\n用乘数的每一位依次乘被乘数，然后将结果相加。`
  } else if (operation === '/') {
    return `${num1} ${operator} ${num2} = ${answer}\n除法是乘法的逆运算，看被除数里包含多少个除数。`
  }
  return ''
}

const startAutoPlay = () => {
  reset()
  const interval = setInterval(() => {
    if (showAllSteps.value) {
      clearInterval(interval)
      return
    }
    showNextStep()
  }, 1500)
}

const checkAnswer = () => {
  if (!userAnswer.value) {
    ElMessage.warning('请输入答案')
    return
  }

  showResultFeedback.value = true
  const correct = parseInt(userAnswer.value) === props.problem.answer
  isAnswerCorrect.value = correct

  if (correct) {
    ElMessage.success('回答正确！')
  } else {
    ElMessage.error('回答错误，请查看正确答案')
  }

  emit('complete', {
    correct,
    userAnswer: userAnswer.value,
    correctAnswer: props.problem.answer
  })
}

const nextProblem = () => {
  emit('next')
  reset()
}

const reset = () => {
  currentStep.value = 0
  showAllSteps.value = false
  displayedSteps.value = []
  carryMarks.value = []
  showCarryMarks.value = false
  showAnswer.value = false
  userAnswer.value = ''
  showResultFeedback.value = false
  isAnswerCorrect.value = false
  explanation.value = ''

  if (displayMode.value === 'step' && props.autoPlay) {
    startAutoPlay()
  } else if (displayMode.value === 'step') {
    showNextStep()
  } else if (displayMode.value === 'complete') {
    showAllComplete()
  }
}
</script>

<style scoped>
.vertical-calculation {
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
}

.calculation-container {
  padding: 20px;
}

.mode-selector {
  display: flex;
  justify-content: center;
  margin-bottom: 24px;
}

.calculation-display {
  background: white;
  border-radius: 20px;
  padding: 40px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  margin-bottom: 24px;
  position: relative;
}

.vertical-layout {
  position: relative;
  display: inline-block;
  margin: 0 auto;
  min-width: 200px;
}

.number-row {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 8px 16px;
  position: relative;
}

.number-text {
  font-size: 32px;
  font-weight: bold;
  color: #333;
  font-family: 'Courier New', monospace;
  letter-spacing: 4px;
  min-width: 40px;
  text-align: right;
}

.operator-sign {
  font-size: 32px;
  font-weight: bold;
  color: #4facfe;
  margin-right: 16px;
}

.first-number .operator-sign {
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
}

.underline {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: #333;
}

.underline.double {
  height: 4px;
  background: #4facfe;
}

.result-row {
  margin-top: 12px;
}

.result-text {
  color: #4facfe;
}

.result-text.placeholder {
  color: #ddd;
}

/* 进位标记 */
.carry-marks {
  position: absolute;
  top: -10px;
  left: 0;
  right: 0;
  height: 30px;
}

.carry-mark {
  position: absolute;
  font-size: 18px;
  font-weight: bold;
  transform: translateX(-50%);
  animation: carryFadeIn 0.5s;
}

.carry-mark.carry {
  color: #67c23a;
}

.carry-mark.borrow {
  color: #f56c6c;
}

/* 中间步骤 */
.intermediate-steps {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px dashed #ddd;
}

.step-row {
  display: flex;
  justify-content: flex-end;
  padding: 8px 16px;
  font-size: 16px;
  color: #666;
  animation: stepSlideIn 0.3s;
}

.step-row.highlighted {
  color: #4facfe;
  font-weight: bold;
  font-size: 18px;
}

.step-text {
  font-family: 'Courier New', monospace;
}

/* 练习模式 */
.practice-input-row {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

.practice-input {
  width: 200px !important;
}

.practice-input :deep(.el-input__inner) {
  font-size: 32px;
  text-align: center;
  font-weight: bold;
  font-family: 'Courier New', monospace;
  letter-spacing: 4px;
}

/* 结果反馈 */
.result-feedback {
  text-align: center;
  padding: 20px;
  margin-top: 20px;
  border-radius: 12px;
  animation: resultFadeIn 0.5s;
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
.calculation-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  flex-wrap: wrap;
}

/* 说明框 */
.explanation-box {
  background: #fff9e6;
  border: 2px solid #ffd666;
  border-radius: 12px;
  padding: 20px;
  margin-top: 24px;
}

.explanation-title {
  font-size: 16px;
  font-weight: bold;
  color: #d48806;
  margin-bottom: 10px;
}

.explanation-text {
  font-size: 14px;
  color: #333;
  line-height: 1.8;
  white-space: pre-line;
}

/* 动画 */
@keyframes carryFadeIn {
  from {
    opacity: 0;
    transform: translate(-50%, -10px);
  }
  to {
    opacity: 1;
    transform: translate(-50%, 0);
  }
}

@keyframes stepSlideIn {
  from {
    opacity: 0;
    transform: translateX(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes resultFadeIn {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.step-appear-enter-active {
  transition: all 0.3s;
}

.step-appear-enter-from {
  opacity: 0;
  transform: translateX(-20px);
}

.result-fade-enter-active {
  transition: all 0.3s;
}

.result-fade-enter-from {
  opacity: 0;
  transform: scale(0.9);
}

@media (max-width: 768px) {
  .calculation-display {
    padding: 24px;
  }

  .number-text {
    font-size: 24px;
    letter-spacing: 2px;
    min-width: 30px;
  }

  .operator-sign {
    font-size: 24px;
  }

  .practice-input :deep(.el-input__inner) {
    font-size: 24px;
  }
}
</style>
