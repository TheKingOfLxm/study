<template>
  <div class="ai-loading-container">
    <!-- AI Icon with Magic Wand -->
    <div class="ai-icon-wrapper">
      <div class="magic-wand">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M15.23 2.5L21.5 8.77L8.77 21.5L2.5 15.23L15.23 2.5Z" fill="currentColor" stroke="currentColor" stroke-width="1.5"/>
          <circle cx="6" cy="18" r="1.5" fill="white"/>
          <circle cx="9" cy="15" r="1" fill="white"/>
          <circle cx="12" cy="12" r="0.8" fill="white" opacity="0.8"/>
          <circle cx="10" cy="9" r="0.6" fill="white" opacity="0.6"/>
          <circle cx="7" cy="11" r="0.7" fill="white" opacity="0.7"/>
        </svg>
      </div>
      <div class="sparkles">
        <div class="sparkle sparkle-1" v-for="i in 8" :key="i"></div>
      </div>
    </div>

    <!-- Loading Text with Animation -->
    <div class="loading-text-container">
      <div class="loading-text">{{ currentText }}</div>
      <div class="loading-dots">
        <span class="dot"></span>
        <span class="dot"></span>
        <span class="dot"></span>
      </div>
    </div>

    <!-- Progress Bar (Optional) -->
    <div v-if="showProgress" class="progress-container">
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: `${progress}%` }"></div>
      </div>
      <div class="progress-text">{{ progress }}%</div>
    </div>

    <!-- Sub-message -->
    <div v-if="subMessage" class="sub-message">{{ subMessage }}</div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'

const props = defineProps({
  state: {
    type: String,
    default: 'loading', // loading, generating, complete
  },
  showProgress: {
    type: Boolean,
    default: false
  },
  progress: {
    type: Number,
    default: 0
  },
  subject: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['complete'])

const loadingTexts = [
  'AI正在思考中',
  '正在分析你的学习情况',
  '准备生成专属题目',
  '马上就好'
]

const generatingTexts = [
  '正在为你定制题目',
  'AI正在认真出题',
  '题目生成中',
  '再等一下就好'
]

const completeTexts = [
  '题目生成完成',
  '开始答题吧',
  '准备好了吗',
  '加油！'
]

const currentText = ref('')
const textInterval = ref(null)

const getTextsForState = (state) => {
  switch (state) {
    case 'loading':
      return loadingTexts
    case 'generating':
      return generatingTexts
    case 'complete':
      return completeTexts
    default:
      return loadingTexts
  }
}

const startTextRotation = () => {
  const texts = getTextsForState(props.state)
  let index = 0
  currentText.value = texts[0]

  textInterval.value = setInterval(() => {
    index = (index + 1) % texts.length
    currentText.value = texts[index]
  }, 2000)
}

const stopTextRotation = () => {
  if (textInterval.value) {
    clearInterval(textInterval.value)
    textInterval.value = null
  }
}

watch(() => props.state, (newState) => {
  stopTextRotation()
  if (newState !== 'complete') {
    startTextRotation()
  } else {
    currentText.value = completeTexts[0]
    setTimeout(() => {
      emit('complete')
    }, 1500)
  }
}, { immediate: true })

onMounted(() => {
  startTextRotation()
})

onUnmounted(() => {
  stopTextRotation()
})

const subMessage = ref('')
</script>

<style scoped>
.ai-loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 40px;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%);
  border-radius: 24px;
  min-height: 400px;
}

/* AI Icon Wrapper */
.ai-icon-wrapper {
  position: relative;
  width: 120px;
  height: 120px;
  margin-bottom: 32px;
}

.magic-wand {
  width: 100%;
  height: 100%;
  color: #667eea;
  animation: magicRotate 3s ease-in-out infinite;
  filter: drop-shadow(0 0 20px rgba(102, 126, 234, 0.6));
}

.magic-wand svg {
  width: 100%;
  height: 100%;
}

@keyframes magicRotate {
  0%, 100% {
    transform: rotate(-15deg) scale(1);
  }
  50% {
    transform: rotate(15deg) scale(1.1);
  }
}

/* Sparkles */
.sparkles {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.sparkle {
  position: absolute;
  width: 8px;
  height: 8px;
  background: radial-gradient(circle, #ffd700 0%, transparent 70%);
  border-radius: 50%;
  animation: sparkleFloat 2s ease-in-out infinite;
}

.sparkle-1 { top: 10%; left: 10%; animation-delay: 0s; }
.sparkle-1:nth-child(2) { top: 20%; left: 80%; animation-delay: 0.3s; }
.sparkle-1:nth-child(3) { top: 70%; left: 20%; animation-delay: 0.6s; }
.sparkle-1:nth-child(4) { top: 80%; left: 70%; animation-delay: 0.9s; }
.sparkle-1:nth-child(5) { top: 40%; left: 5%; animation-delay: 1.2s; }
.sparkle-1:nth-child(6) { top: 60%; left: 90%; animation-delay: 1.5s; }
.sparkle-1:nth-child(7) { top: 5%; left: 50%; animation-delay: 1.8s; }
.sparkle-1:nth-child(8) { top: 90%; left: 40%; animation-delay: 0.4s; }

@keyframes sparkleFloat {
  0%, 100% {
    opacity: 0;
    transform: translateY(0) scale(0);
  }
  50% {
    opacity: 1;
    transform: translateY(-20px) scale(1);
  }
}

/* Loading Text */
.loading-text-container {
  text-align: center;
  margin-bottom: 24px;
}

.loading-text {
  font-size: 24px;
  font-weight: bold;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 12px;
  min-height: 32px;
  animation: textPulse 2s ease-in-out infinite;
}

@keyframes textPulse {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.8;
    transform: scale(1.02);
  }
}

.loading-dots {
  display: flex;
  justify-content: center;
  gap: 8px;
}

.dot {
  width: 12px;
  height: 12px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 50%;
  animation: dotBounce 1.4s ease-in-out infinite;
}

.dot:nth-child(1) { animation-delay: 0s; }
.dot:nth-child(2) { animation-delay: 0.2s; }
.dot:nth-child(3) { animation-delay: 0.4s; }

@keyframes dotBounce {
  0%, 80%, 100% {
    transform: scale(0.6);
    opacity: 0.5;
  }
  40% {
    transform: scale(1);
    opacity: 1;
  }
}

/* Progress Bar */
.progress-container {
  width: 100%;
  max-width: 300px;
  margin: 0 auto 24px;
}

.progress-bar {
  width: 100%;
  height: 8px;
  background: rgba(102, 126, 234, 0.2);
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 8px;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
  border-radius: 4px;
  transition: width 0.3s ease;
  position: relative;
  overflow: hidden;
}

.progress-fill::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
  animation: shimmer 2s infinite;
}

@keyframes shimmer {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(100%);
  }
}

.progress-text {
  text-align: center;
  font-size: 14px;
  color: #667eea;
  font-weight: 600;
}

/* Sub Message */
.sub-message {
  font-size: 16px;
  color: #666;
  text-align: center;
  max-width: 400px;
  line-height: 1.6;
}

/* Complete State Animation */
.ai-loading-container[data-state="complete"] .magic-wand {
  animation: completeMagic 0.6s ease-out forwards;
}

@keyframes completeMagic {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.2);
  }
  100% {
    transform: scale(1) rotate(360deg);
  }
}
</style>
