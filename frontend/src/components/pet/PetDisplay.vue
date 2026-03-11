<template>
  <div class="pet-display" :class="{ 'can-click': clickable }" @click="handleClick">
    <!-- 宠物SVG容器 -->
    <div class="pet-svg-container" :style="{ transform: `scale(${scale})` }">
      <div v-html="petSvg" class="pet-svg"></div>
    </div>

    <!-- 宠物信息 -->
    <div class="pet-info" v-if="showInfo">
      <div class="pet-name">{{ pet.name }}</div>
      <div class="pet-stage">{{ stageInfo.name }}</div>
    </div>

    <!-- 进化特效 -->
    <transition name="evolve">
      <div v-if="showEvolveEffect" class="evolve-effect">
        <div class="evolve-stars">✨✨✨</div>
        <div class="evolve-text">进化成功！</div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'

const props = defineProps({
  pet: {
    type: Object,
    required: true
  },
  stage: {
    type: Number,
    required: true
  },
  scale: {
    type: Number,
    default: 1
  },
  clickable: {
    type: Boolean,
    default: true
  },
  showInfo: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['click'])

const showEvolveEffect = ref(false)

// 宠物进化阶段的SVG
const PET_STAGES_SVG = {
  1: {
    name: '龙蛋宝宝',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="eggGrad" cx="30%" cy="30%">
          <stop offset="0%" style="stop-color:#FFE4E1"/>
          <stop offset="100%" style="stop-color:#FFB6C1"/>
        </radialGradient>
        <filter id="eggGlow">
          <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      <!-- 蛋体 -->
      <ellipse cx="100" cy="120" rx="60" ry="70" fill="url(#eggGrad)" stroke="#FF69B4" stroke-width="3"/>
      <!-- 高光 -->
      <ellipse cx="85" cy="100" rx="8" ry="12" fill="#FFD700" opacity="0.6"/>
      <!-- 花纹 -->
      <path d="M70 90 Q60 85 65 75" stroke="#FF69B4" stroke-width="2" fill="none"/>
      <path d="M130 90 Q140 85 135 75" stroke="#FF69B4" stroke-width="2" fill="none"/>
      <circle cx="100" cy="140" r="15" fill="#FF69B4" opacity="0.3"/>
      <!-- 心形装饰 -->
      <path d="M90 110 C90 105 95 100 100 105 C105 100 110 105 110 110 C110 115 105 120 100 125 C95 120 90 115 90 110" fill="#FF69B4" opacity="0.5"/>
    </svg>`
  },
  2: {
    name: '火焰幼龙',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="dragonGrad2" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#FFE4B5"/>
          <stop offset="100%" style="stop-color:#FFA500"/>
        </linearGradient>
      </defs>
      <!-- 身体 -->
      <ellipse cx="100" cy="110" rx="45" ry="35" fill="url(#dragonGrad2)" stroke="#FF8C00" stroke-width="2"/>
      <!-- 头 -->
      <circle cx="100" cy="70" r="30" fill="url(#dragonGrad2)" stroke="#FF8C00" stroke-width="2"/>
      <!-- 眼睛 -->
      <circle cx="88" cy="65" r="8" fill="white"/>
      <circle cx="112" cy="65" r="8" fill="white"/>
      <circle cx="90" cy="67" r="4" fill="#333"/>
      <circle cx="114" cy="67" r="4" fill="#333"/>
      <circle cx="91" cy="65" r="2" fill="white"/>
      <circle cx="115" cy="65" r="2" fill="white"/>
      <!-- 腮红 -->
      <ellipse cx="75" cy="75" rx="8" ry="5" fill="#FF6B6B" opacity="0.4"/>
      <ellipse cx="125" cy="75" rx="8" ry="5" fill="#FF6B6B" opacity="0.4"/>
      <!-- 微笑 -->
      <path d="M90 82 Q100 90 110 82" stroke="#333" stroke-width="2" fill="none" stroke-linecap="round"/>
      <!-- 小翅膀 -->
      <ellipse cx="55" cy="100" rx="15" ry="8" fill="#FFD700" opacity="0.7"/>
      <ellipse cx="145" cy="100" rx="15" ry="8" fill="#FFD700" opacity="0.7"/>
      <!-- 小尾巴 -->
      <path d="M145 120 Q165 110 160 130" stroke="#FF8C00" stroke-width="6" fill="none" stroke-linecap="round"/>
      <!-- 小角 -->
      <path d="M80 45 L75 30" stroke="#FFD700" stroke-width="4" stroke-linecap="round"/>
      <path d="M120 45 L125 30" stroke="#FFD700" stroke-width="4" stroke-linecap="round"/>
    </svg>`
  },
  3: {
    name: '成长火龙',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="dragonGrad3" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#FFD700"/>
          <stop offset="100%" style="stop-color:#FF6347"/>
        </linearGradient>
      </defs>
      <!-- 身体 -->
      <ellipse cx="100" cy="115" rx="50" ry="40" fill="url(#dragonGrad3)" stroke="#FF4500" stroke-width="2"/>
      <!-- 头 -->
      <circle cx="100" cy="65" r="35" fill="url(#dragonGrad3)" stroke="#FF4500" stroke-width="2"/>
      <!-- 眼睛 -->
      <ellipse cx="85" cy="60" rx="10" ry="12" fill="white"/>
      <ellipse cx="115" cy="60" rx="10" ry="12" fill="white"/>
      <circle cx="88" cy="62" r="5" fill="#333"/>
      <circle cx="118" cy="62" r="5" fill="#333"/>
      <circle cx="89" cy="60" r="2" fill="white"/>
      <circle cx="119" cy="60" r="2" fill="white"/>
      <!-- 眉毛 -->
      <path d="M75 50 Q85 45 95 50" stroke="#8B4513" stroke-width="2" fill="none"/>
      <path d="M105 50 Q115 45 125 50" stroke="#8B4513" stroke-width="2" fill="none"/>
      <!-- 鼻子 -->
      <ellipse cx="100" cy="75" rx="4" ry="3" fill="#FF6347"/>
      <!-- 微笑 -->
      <path d="M85 82 Q100 92 115 82" stroke="#333" stroke-width="2" fill="none" stroke-linecap="round"/>
      <!-- 大翅膀 -->
      <path d="M50 95 Q20 70 40 50 Q60 70 50 95" fill="#FFD700" stroke="#FF8C00" stroke-width="2"/>
      <path d="M150 95 Q180 70 160 50 Q140 70 150 95" fill="#FFD700" stroke="#FF8C00" stroke-width="2"/>
      <!-- 尾巴 -->
      <path d="M150 125 Q180 110 175 140 Q185 160 170 155" stroke="#FF4500" stroke-width="8" fill="none" stroke-linecap="round"/>
      <!-- 角 -->
      <path d="M75 35 L65 15" stroke="#FFD700" stroke-width="5" stroke-linecap="round"/>
      <path d="M125 35 L135 15" stroke="#FFD700" stroke-width="5" stroke-linecap="round"/>
      <!-- 脚 -->
      <ellipse cx="70" cy="155" rx="12" ry="8" fill="url(#dragonGrad3)"/>
      <ellipse cx="130" cy="155" rx="12" ry="8" fill="url(#dragonGrad3)"/>
    </svg>`
  },
  4: {
    name: '烈焰龙',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="dragonGrad4" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#FF4500"/>
          <stop offset="100%" style="stop-color:#DC143C"/>
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      <!-- 火焰光环 -->
      <circle cx="100" cy="100" r="80" fill="#FF4500" opacity="0.1"/>
      <!-- 身体 -->
      <ellipse cx="100" cy="120" rx="55" ry="45" fill="url(#dragonGrad4)" stroke="#8B0000" stroke-width="2"/>
      <!-- 头 -->
      <circle cx="100" cy="60" r="40" fill="url(#dragonGrad4)" stroke="#8B0000" stroke-width="2"/>
      <!-- 眼睛 -->
      <ellipse cx="82" cy="55" rx="12" ry="14" fill="white"/>
      <ellipse cx="118" cy="55" rx="12" ry="14" fill="white"/>
      <circle cx="85" cy="57" r="6" fill="#FFD700"/>
      <circle cx="121" cy="57" r="6" fill="#FFD700"/>
      <circle cx="86" cy="55" r="3" fill="#333"/>
      <circle cx="122" cy="55" r="3" fill="#333"/>
      <!-- 火焰纹路 -->
      <path d="M85 70 Q100 80 115 70" stroke="#FFD700" stroke-width="2" fill="none" filter="url(#glow)"/>
      <!-- 威严表情 -->
      <path d="M75 45 Q85 40 95 48" stroke="#8B0000" stroke-width="3" fill="none"/>
      <path d="M125 45 Q115 40 105 48" stroke="#8B0000" stroke-width="3" fill="none"/>
      <!-- 嘴巴 -->
      <path d="M85 75 Q100 85 115 75" stroke="#333" stroke-width="2" fill="none" stroke-linecap="round"/>
      <!-- 强壮翅膀 -->
      <path d="M45 100 Q10 60 35 35 Q65 60 45 100" fill="#FF6347" stroke="#8B0000" stroke-width="2"/>
      <path d="M155 100 Q190 60 165 35 Q135 60 155 100" fill="#FF6347" stroke="#8B0000" stroke-width="2"/>
      <!-- 尾巴 -->
      <path d="M155 140 Q195 115 190 150 Q200 180 180 175" stroke="#DC143C" stroke-width="10" fill="none" stroke-linecap="round" filter="url(#glow)"/>
      <!-- 角 -->
      <path d="M70 25 L55 0" stroke="#FFD700" stroke-width="6" stroke-linecap="round"/>
      <path d="M130 25 L145 0" stroke="#FFD700" stroke-width="6" stroke-linecap="round"/>
      <!-- 脚 -->
      <ellipse cx="65" cy="165" rx="15" ry="10" fill="url(#dragonGrad4)"/>
      <ellipse cx="135" cy="165" rx="15" ry="10" fill="url(#dragonGrad4)"/>
      <!-- 火焰装饰 -->
      <circle cx="45" cy="55" r="5" fill="#FFD700" opacity="0.6"/>
      <circle cx="155" cy="55" r="5" fill="#FFD700" opacity="0.6"/>
    </svg>`
  },
  5: {
    name: '炎龙骑士',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="dragonGrad5" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#FF6347"/>
          <stop offset="50%" style="stop-color:#FF4500"/>
          <stop offset="100%" style="stop-color:#8B0000"/>
        </linearGradient>
        <filter id="fireGlow">
          <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      <!-- 火焰光环 -->
      <circle cx="100" cy="100" r="90" fill="#FF4500" opacity="0.15"/>
      <!-- 身体 -->
      <ellipse cx="100" cy="125" rx="60" ry="50" fill="url(#dragonGrad5)" stroke="#4A0000" stroke-width="3"/>
      <!-- 头 -->
      <circle cx="100" cy="55" r="45" fill="url(#dragonGrad5)" stroke="#4A0000" stroke-width="3"/>
      <!-- 眼睛 -->
      <ellipse cx="78" cy="50" rx="14" ry="16" fill="white"/>
      <ellipse cx="122" cy="50" rx="14" ry="16" fill="white"/>
      <circle cx="81" cy="52" r="7" fill="#FFD700" filter="url(#fireGlow)"/>
      <circle cx="125" cy="52" r="7" fill="#FFD700" filter="url(#fireGlow)"/>
      <circle cx="82" cy="50" r="4" fill="#333"/>
      <circle cx="126" cy="50" r="4" fill="#333"/>
      <!-- 鳞片纹理 -->
      <path d="M85 70 L100 75 L115 70" stroke="#FFD700" stroke-width="2" fill="none" opacity="0.5"/>
      <path d="M85 80 L100 85 L115 80" stroke="#FFD700" stroke-width="2" fill="none" opacity="0.5"/>
      <!-- 威严表情 -->
      <path d="M70 35 Q82 28 95 38" stroke="#4A0000" stroke-width="4" fill="none"/>
      <path d="M130 35 Q118 28 105 38" stroke="#4A0000" stroke-width="4" fill="none"/>
      <!-- 嘴巴 -->
      <path d="M82 90 Q100 100 118 90" stroke="#333" stroke-width="2" fill="none" stroke-linecap="round"/>
      <!-- 巨大翅膀 -->
      <path d="M40 105 Q0 50 30 20 Q70 50 40 105" fill="#FF4500" stroke="#4A0000" stroke-width="2"/>
      <path d="M50 100 Q20 60 40 35" stroke="#FFD700" stroke-width="2" fill="none"/>
      <path d="M160 105 Q200 50 170 20 Q130 50 160 105" fill="#FF4500" stroke="#4A0000" stroke-width="2"/>
      <path d="M150 100 Q180 60 160 35" stroke="#FFD700" stroke-width="2" fill="none"/>
      <!-- 尾巴 -->
      <path d="M160 150 Q200 120 195 160 Q210 200 185 195" stroke="#8B0000" stroke-width="12" fill="none" stroke-linecap="round" filter="url(#fireGlow)"/>
      <!-- 角 -->
      <path d="M65 15 L45 -15" stroke="#FFD700" stroke-width="7" stroke-linecap="round"/>
      <path d="M135 15 L155 -15" stroke="#FFD700" stroke-width="7" stroke-linecap="round"/>
      <!-- 脚 -->
      <ellipse cx="60" cy="175" rx="18" ry="12" fill="url(#dragonGrad5)"/>
      <ellipse cx="140" cy="175" rx="18" ry="12" fill="url(#dragonGrad5)"/>
      <!-- 火焰装饰 -->
      <circle cx="35" cy="50" r="6" fill="#FFD700" filter="url(#fireGlow)"/>
      <circle cx="165" cy="50" r="6" fill="#FFD700" filter="url(#fireGlow)"/>
      <circle cx="100" cy="180" r="4" fill="#FFD700" filter="url(#fireGlow)"/>
    </svg>`
  },
  6: {
    name: '远古炎龙皇',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="dragonGrad6" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#FFD700"/>
          <stop offset="30%" style="stop-color:#FF6347"/>
          <stop offset="70%" style="stop-color:#DC143C"/>
          <stop offset="100%" style="stop-color:#4A0000"/>
        </linearGradient>
        <filter id="royalGlow">
          <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
        <radialGradient id="auraGrad" cx="50%" cy="50%">
          <stop offset="0%" style="stop-color:#FFD700" stop-opacity="0.3"/>
          <stop offset="100%" style="stop-color:#FFD700" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <!-- 皇家光环 -->
      <circle cx="100" cy="100" r="95" fill="url(#auraGrad)"/>
      <circle cx="100" cy="100" r="85" fill="none" stroke="#FFD700" stroke-width="2" stroke-dasharray="5,5" opacity="0.5"/>
      <!-- 身体 -->
      <ellipse cx="100" cy="130" rx="65" ry="55" fill="url(#dragonGrad6)" stroke="#2A0000" stroke-width="3"/>
      <!-- 头 -->
      <circle cx="100" cy="50" r="50" fill="url(#dragonGrad6)" stroke="#2A0000" stroke-width="3"/>
      <!-- 王冠 -->
      <path d="M55 30 L65 10 L75 25 L85 5 L95 25 L100 0 L105 25 L115 5 L125 25 L135 10 L145 30" fill="#FFD700" stroke="#DAA520" stroke-width="2"/>
      <circle cx="100" cy="5" r="4" fill="#DC143C"/>
      <!-- 眼睛 -->
      <ellipse cx="75" cy="45" rx="15" ry="18" fill="white"/>
      <ellipse cx="125" cy="45" rx="15" ry="18" fill="white"/>
      <circle cx="78" cy="47" r="8" fill="#FFD700" filter="url(#royalGlow)"/>
      <circle cx="128" cy="47" r="8" fill="#FFD700" filter="url(#royalGlow)"/>
      <circle cx="79" cy="45" r="5" fill="#333"/>
      <circle cx="129" cy="45" r="5" fill="#333"/>
      <circle cx="80" cy="43" r="2" fill="white"/>
      <circle cx="130" cy="43" r="2" fill="white"/>
      <!-- 皇家鳞片 -->
      <path d="M80 65 L100 72 L120 65" stroke="#FFD700" stroke-width="2" fill="none" filter="url(#royalGlow)"/>
      <path d="M75 78 L100 85 L125 78" stroke="#FFD700" stroke-width="2" fill="none" filter="url(#royalGlow)"/>
      <path d="M80 90 L100 97 L120 90" stroke="#FFD700" stroke-width="2" fill="none" filter="url(#royalGlow)"/>
      <!-- 威严表情 -->
      <path d="M65 30 Q78 20 93 32" stroke="#2A0000" stroke-width="4" fill="none"/>
      <path d="M135 30 Q122 20 107 32" stroke="#2A0000" stroke-width="4" fill="none"/>
      <!-- 嘴巴 -->
      <path d="M80 102 Q100 115 120 102" stroke="#333" stroke-width="2" fill="none" stroke-linecap="round"/>
      <!-- 皇家翅膀 -->
      <path d="M35 110 Q-10 45 25 10 Q75 40 35 110" fill="#DC143C" stroke="#2A0000" stroke-width="2"/>
      <path d="M40 100 Q5 55 30 25" stroke="#FFD700" stroke-width="2" fill="none"/>
      <path d="M50 95 Q20 60 40 35" stroke="#FFD700" stroke-width="2" fill="none"/>
      <path d="M165 110 Q210 45 175 10 Q125 40 165 110" fill="#DC143C" stroke="#2A0000" stroke-width="2"/>
      <path d="M160 100 Q195 55 170 25" stroke="#FFD700" stroke-width="2" fill="none"/>
      <path d="M150 95 Q180 60 160 35" stroke="#FFD700" stroke-width="2" fill="none"/>
      <!-- 尾巴 -->
      <path d="M165 165 Q210 130 205 175 Q220 220 195 215" stroke="#4A0000" stroke-width="14" fill="none" stroke-linecap="round" filter="url(#royalGlow)"/>
      <!-- 皇家角 -->
      <path d="M60 10 L35 -25" stroke="#FFD700" stroke-width="8" stroke-linecap="round"/>
      <path d="M140 10 L165 -25" stroke="#FFD700" stroke-width="8" stroke-linecap="round"/>
      <!-- 脚 -->
      <ellipse cx="55" cy="185" rx="20" ry="14" fill="url(#dragonGrad6)"/>
      <ellipse cx="145" cy="185" rx="20" ry="14" fill="url(#dragonGrad6)"/>
      <!-- 星星装饰 -->
      <text x="30" y="40" font-size="12" fill="#FFD700" filter="url(#royalGlow)">✦</text>
      <text x="165" y="35" font-size="10" fill="#FFD700" filter="url(#royalGlow)">✦</text>
      <text x="20" y="150" font-size="8" fill="#FFD700" filter="url(#royalGlow)">✦</text>
      <text x="175" y="140" font-size="9" fill="#FFD700" filter="url(#royalGlow)">✦</text>
    </svg>`
  }
}

const stageInfo = computed(() => PET_STAGES_SVG[props.stage] || PET_STAGES_SVG[1])

const petSvg = computed(() => stageInfo.value.svg)

const handleClick = () => {
  if (props.clickable) {
    emit('click')
  }
}

const showEvolveAnimation = () => {
  showEvolveEffect.value = true
  setTimeout(() => {
    showEvolveEffect.value = false
  }, 2000)
}

defineExpose({
  showEvolveAnimation
})
</script>

<style scoped>
.pet-display {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  cursor: default;
}

.pet-display.can-click {
  cursor: pointer;
  transition: transform 0.3s ease;
}

.pet-display.can-click:hover {
  transform: scale(1.05);
}

.pet-display.can-click:active {
  transform: scale(0.98);
}

.pet-svg-container {
  width: 200px;
  height: 200px;
  transition: transform 0.3s ease;
}

.pet-svg {
  width: 100%;
  height: 100%;
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.1));
}

.pet-info {
  margin-top: 12px;
  text-align: center;
}

.pet-name {
  font-size: 18px;
  font-weight: bold;
  color: #333;
  margin-bottom: 4px;
}

.pet-stage {
  font-size: 14px;
  color: #999;
}

/* 进化特效 */
.evolve-effect {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  z-index: 10;
  pointer-events: none;
}

.evolve-stars {
  font-size: 32px;
  animation: rotate 1s linear infinite;
}

.evolve-text {
  font-size: 24px;
  font-weight: bold;
  color: #FFD700;
  text-shadow: 0 0 10px #FFD700;
  margin-top: 8px;
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.evolve-enter-active,
.evolve-leave-active {
  transition: opacity 0.5s ease;
}

.evolve-enter-from,
.evolve-leave-to {
  opacity: 0;
}
</style>
