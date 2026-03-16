<template>
  <div class="grade-selector">
    <div class="grades-grid">
      <div
        v-for="grade in grades"
        :key="grade.value"
        :class="['grade-card', { active: modelValue === grade.value }]"
        @click="selectGrade(grade.value)"
      >
        <div class="grade-icon" :style="{ background: grade.gradient }">
          {{ grade.icon }}
        </div>
        <div class="grade-name">{{ grade.label }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'

const props = defineProps({
  modelValue: {
    type: Number,
    default: 1
  }
})

const emit = defineEmits(['update:modelValue'])

const grades = [
  { value: 1, label: '一年级', icon: '🌱', gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
  { value: 2, label: '二年级', icon: '🌿', gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' },
  { value: 3, label: '三年级', icon: '🌳', gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' },
  { value: 4, label: '四年级', icon: '📚', gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' },
  { value: 5, label: '五年级', icon: '🎯', gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)' },
  { value: 6, label: '六年级', icon: '🚀', gradient: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)' }
]

const selectGrade = (value) => {
  emit('update:modelValue', value)
}
</script>

<style scoped>
.grade-selector {
  width: 100%;
}

.grades-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 16px;
  padding: 20px;
}

.grade-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  border: 3px solid transparent;
}

.grade-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.15);
}

.grade-card.active {
  transform: scale(1.08);
  border-color: #667eea;
  box-shadow: 0 0 24px rgba(102, 126, 234, 0.5);
}

.grade-icon {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  margin: 0 auto 12px;
  transition: all 0.3s;
}

.grade-card:hover .grade-icon {
  transform: scale(1.1) rotate(5deg);
}

.grade-card.active .grade-icon {
  animation: pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1);
    box-shadow: 0 0 0 0 rgba(102, 126, 234, 0.7);
  }
  50% {
    transform: scale(1.05);
    box-shadow: 0 0 0 10px rgba(102, 126, 234, 0);
  }
}

.grade-name {
  font-size: 16px;
  font-weight: bold;
  color: #333;
}

.grade-card.active .grade-name {
  color: #667eea;
}

@media (max-width: 768px) {
  .grades-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
    padding: 16px;
  }

  .grade-card {
    padding: 16px;
  }

  .grade-icon {
    width: 50px;
    height: 50px;
    font-size: 28px;
  }

  .grade-name {
    font-size: 14px;
  }
}
</style>
