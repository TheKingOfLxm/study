<template>
  <div class="component-demo">
    <!-- 头部横幅 -->
    <div class="header-banner">
      <div class="banner-content">
        <h1 class="page-title">组件展示</h1>
        <p class="subtitle">学霸小助手新增组件演示</p>
      </div>
    </div>

    <!-- 组件标签页 -->
    <div class="demo-tabs">
      <div
        v-for="tab in tabs"
        :key="tab.value"
        :class="['tab-item', { active: currentTab === tab.value }]"
        @click="currentTab = tab.value"
      >
        <span class="tab-icon">{{ tab.icon }}</span>
        <span class="tab-label">{{ tab.label }}</span>
      </div>
    </div>

    <!-- 组件展示区 -->
    <div class="demo-content">
      <!-- GradeSelector -->
      <div v-if="currentTab === 'grade'" class="demo-section">
        <h2 class="section-title">年级选择器</h2>
        <p class="section-desc">用于注册时选择年级，或个人中心修改年级</p>
        <div class="component-wrapper">
          <GradeSelector v-model="demoGrade" />
        </div>
        <div class="demo-code">
          <h4>当前选中：{{ demoGrade }} 年级</h4>
        </div>
      </div>

      <!-- FillInBlankQuiz -->
      <div v-if="currentTab === 'chinese'" class="demo-section">
        <h2 class="section-title">语文填空题</h2>
        <p class="section-desc">支持输入和选择两种模式，提供即时反馈</p>
        <div class="component-wrapper">
          <FillInBlankQuiz
            :questions="chineseQuestions"
            @complete="handleChineseComplete"
          />
        </div>
      </div>

      <!-- VerticalCalculation -->
      <div v-if="currentTab === 'math'" class="demo-section">
        <h2 class="section-title">数学竖式计算</h2>
        <p class="section-desc">标准竖式格式，支持逐步、完整、练习三种模式</p>
        <div class="component-wrapper">
          <VerticalCalculation
            :problem="mathProblem"
            @next="nextMathProblem"
          />
        </div>
        <div class="demo-controls">
          <el-button @click="randomMathProblem">随机出题</el-button>
        </div>
      </div>

      <!-- ListenAndSelect -->
      <div v-if="currentTab === 'english'" class="demo-section">
        <h2 class="section-title">英语听音选图</h2>
        <p class="section-desc">点击播放发音，选择对应图片</p>
        <div class="component-wrapper">
          <ListenAndSelect
            :questions="englishQuestions"
            :auto-play="true"
            @complete="handleEnglishComplete"
          />
        </div>
      </div>

      <!-- WrongQuestionsBook -->
      <div v-if="currentTab === 'wrong'" class="demo-section full-width">
        <h2 class="section-title">错题本</h2>
        <p class="section-desc">查看和管理错题，支持重做和标记已掌握</p>
        <div class="component-wrapper">
          <WrongQuestionsBook v-if="currentTab === 'wrong'" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import GradeSelector from '@/components/common/GradeSelector.vue'
import FillInBlankQuiz from '@/components/chinese/FillInBlankQuiz.vue'
import VerticalCalculation from '@/components/math/VerticalCalculation.vue'
import ListenAndSelect from '@/components/english/ListenAndSelect.vue'
import WrongQuestionsBook from '@/views/WrongQuestionsBook.vue'

const currentTab = ref('grade')
const demoGrade = ref(1)

const tabs = [
  { value: 'grade', label: '年级选择器', icon: '🎯' },
  { value: 'chinese', label: '语文填空', icon: '📖' },
  { value: 'math', label: '数学竖式', icon: '🧮' },
  { value: 'english', label: '英语听选', icon: '✏️' },
  { value: 'wrong', label: '错题本', icon: '📝' }
]

// 语文填空题示例数据
const chineseQuestions = ref([
  {
    mode: 'input',
    sentence: '春眠不觉晓，处处闻___鸟。',
    answers: ['啼']
  },
  {
    mode: 'choice',
    question: '选择正确的词语填空：____的天空',
    blanks: ['____的天空'],
    choices: ['蓝蓝的', '红红的', '绿绿的', '黄黄的'],
    answers: ['蓝蓝的']
  }
])

// 数学竖式题示例数据
const mathProblem = ref({
  num1: 345,
  num2: 123,
  operation: '+',
  answer: 468
})

const randomMathProblem = () => {
  const operations = ['+', '-', '×']
  const operation = operations[Math.floor(Math.random() * operations.length)]

  let num1, num2, answer

  if (operation === '+') {
    num1 = Math.floor(Math.random() * 900) + 100
    num2 = Math.floor(Math.random() * 900) + 100
    answer = num1 + num2
  } else if (operation === '-') {
    num1 = Math.floor(Math.random() * 900) + 100
    num2 = Math.floor(Math.random() * num1)
    answer = num1 - num2
  } else {
    num1 = Math.floor(Math.random() * 20) + 2
    num2 = Math.floor(Math.random() * 10) + 2
    answer = num1 * num2
  }

  mathProblem.value = {
    num1,
    num2,
    operation,
    answer
  }
}

const nextMathProblem = () => {
  randomMathProblem()
  ElMessage.success('准备下一题')
}

// 英语听音选图示例数据（使用 emoji）
const englishQuestions = ref([
  {
    word: 'apple',
    options: [
      { emoji: '🍎', text: '苹果', isCorrect: true },
      { emoji: '🍌', text: '香蕉', isCorrect: false },
      { emoji: '🍊', text: '橙子', isCorrect: false },
      { emoji: '🍇', text: '葡萄', isCorrect: false }
    ]
  },
  {
    word: 'cat',
    options: [
      { emoji: '🐱', text: '猫', isCorrect: true },
      { emoji: '🐶', text: '狗', isCorrect: false },
      { emoji: '🐰', text: '兔子', isCorrect: false },
      { emoji: '🐻', text: '熊', isCorrect: false }
    ]
  },
  {
    word: 'book',
    options: [
      { emoji: '📚', text: '书', isCorrect: true },
      { emoji: '✏️', text: '笔', isCorrect: false },
      { emoji: '📏', text: '尺子', isCorrect: false },
      { emoji: '🎒', text: '书包', isCorrect: false }
    ]
  },
  {
    word: 'red',
    options: [
      { emoji: '🔴', text: '红色', isCorrect: true },
      { emoji: '🔵', text: '蓝色', isCorrect: false },
      { emoji: '🟢', text: '绿色', isCorrect: false },
      { emoji: '🟡', text: '黄色', isCorrect: false }
    ]
  }
])

const handleChineseComplete = (data) => {
  const correct = Object.values(data.results).filter(r => r.correct).length
  ElMessage.success(`语文测试完成！正确率：${correct}/${chineseQuestions.value.length}`)
}

const handleEnglishComplete = (data) => {
  ElMessage.success(`英语测试完成！正确率：${data.correctCount}/${englishQuestions.value.length}，获得 ${data.totalExp} 经验`)
}
</script>

<style scoped>
.component-demo {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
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

.demo-tabs {
  display: flex;
  gap: 12px;
  padding: 30px;
  justify-content: center;
  flex-wrap: wrap;
}

.tab-item {
  background: white;
  border-radius: 16px;
  padding: 16px 24px;
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
}

.tab-item:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.tab-item.active {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
  box-shadow: 0 8px 24px rgba(240, 147, 251, 0.4);
}

.tab-icon {
  font-size: 24px;
}

.tab-label {
  font-size: 16px;
  font-weight: bold;
}

.demo-content {
  padding: 20px 40px 40px;
}

.demo-section {
  max-width: 1000px;
  margin: 0 auto;
}

.demo-section.full-width {
  max-width: 1400px;
}

.section-title {
  font-size: 32px;
  color: white;
  text-align: center;
  margin: 0 0 10px 0;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
}

.section-desc {
  text-align: center;
  color: rgba(255, 255, 255, 0.9);
  font-size: 16px;
  margin-bottom: 30px;
}

.component-wrapper {
  background: white;
  border-radius: 24px;
  padding: 30px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  margin-bottom: 20px;
}

.demo-code {
  background: #f5f5f5;
  border-radius: 12px;
  padding: 20px;
  margin-top: 20px;
}

.demo-code h4 {
  margin: 0;
  color: #667eea;
  font-size: 16px;
}

.demo-controls {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 20px;
}

@media (max-width: 768px) {
  .page-title {
    font-size: 32px;
  }

  .demo-tabs {
    padding: 20px 16px;
  }

  .tab-item {
    padding: 12px 16px;
  }

  .tab-icon {
    font-size: 20px;
  }

  .tab-label {
    font-size: 14px;
  }

  .demo-content {
    padding: 20px 16px;
  }

  .component-wrapper {
    padding: 20px;
  }
}
</style>
