<template>
  <div class="wrong-questions-book">
    <!-- 头部横幅 -->
    <div class="header-banner">
      <div class="banner-content">
        <h1 class="page-title">错题本</h1>
        <p class="subtitle">复习错题，查漏补缺</p>
      </div>
    </div>

    <!-- 科目筛选 -->
    <div class="filter-bar">
      <div class="filter-tabs">
        <div
          v-for="subject in subjects"
          :key="subject.value"
          :class="['filter-tab', { active: currentSubject === subject.value }]"
          @click="switchSubject(subject.value)"
        >
          <span class="tab-icon">{{ subject.icon }}</span>
          <span class="tab-label">{{ subject.label }}</span>
        </div>
      </div>
    </div>

    <!-- 错题列表 -->
    <div v-loading="loading" class="content-section">
      <div v-if="filteredQuestions.length === 0" class="empty-state">
        <div class="empty-icon">📝</div>
        <div class="empty-text">暂无错题</div>
        <div class="empty-hint">继续努力学习吧！</div>
      </div>

      <div v-else class="questions-grid">
        <div
          v-for="question in filteredQuestions"
          :key="question.id"
          :class="['question-card', `subject-${question.subject}`]"
          @click="openQuestionDetail(question)"
        >
          <div class="question-header">
            <span :class="['subject-badge', `subject-${question.subject}`]">
              {{ getSubjectLabel(question.subject) }}
            </span>
            <span class="question-date">{{ formatDate(question.createdAt) }}</span>
          </div>

          <div class="question-content">
            <div class="question-text">{{ question.question }}</div>
            <div class="answer-comparison">
              <div class="answer-item wrong">
                <span class="answer-label">你的答案：</span>
                <span class="answer-value">{{ question.userAnswer }}</span>
              </div>
              <div class="answer-item correct">
                <span class="answer-label">正确答案：</span>
                <span class="answer-value">{{ question.correctAnswer }}</span>
              </div>
            </div>
          </div>

          <div class="question-actions">
            <el-button
              type="primary"
              size="small"
              round
              @click.stop="redoQuestion(question)"
            >
              重做
            </el-button>
            <el-button
              v-if="!question.mastered"
              type="success"
              size="small"
              round
              @click.stop="markAsMastered(question)"
            >
              标记已掌握
            </el-button>
            <el-tag v-else type="success" size="small">已掌握</el-tag>
          </div>
        </div>
      </div>
    </div>

    <!-- 题目详情弹窗 -->
    <el-dialog
      v-model="detailDialogVisible"
      title=""
      width="70%"
      class="question-detail-dialog"
      destroy-on-close
    >
      <div v-if="selectedQuestion" class="question-detail">
        <div class="detail-header">
          <span :class="['subject-badge-large', `subject-${selectedQuestion.subject}`]">
            {{ getSubjectLabel(selectedQuestion.subject) }}
          </span>
        </div>

        <div class="detail-question">
          <h3>题目</h3>
          <p class="question-text-large">{{ selectedQuestion.question }}</p>
        </div>

        <div class="detail-answers">
          <div class="answer-block wrong">
            <h4>你的答案</h4>
            <p>{{ selectedQuestion.userAnswer }}</p>
          </div>
          <div class="answer-block correct">
            <h4>正确答案</h4>
            <p>{{ selectedQuestion.correctAnswer }}</p>
          </div>
        </div>

        <div v-if="selectedQuestion.explanation" class="detail-explanation">
          <h4>解析</h4>
          <p>{{ selectedQuestion.explanation }}</p>
        </div>

        <div class="detail-actions">
          <el-button size="large" round @click="detailDialogVisible = false">
            关闭
          </el-button>
          <el-button
            type="primary"
            size="large"
            round
            @click="redoQuestion(selectedQuestion)"
          >
            重新练习
          </el-button>
          <el-button
            v-if="!selectedQuestion.mastered"
            type="success"
            size="large"
            round
            @click="markAsMastered(selectedQuestion)"
          >
            标记已掌握
          </el-button>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import api from '@/utils/api'

const loading = ref(false)
const currentSubject = ref('all')
const questions = ref([])
const detailDialogVisible = ref(false)
const selectedQuestion = ref(null)

const subjects = [
  { value: 'all', label: '全部', icon: '📚' },
  { value: 'chinese', label: '语文', icon: '📖' },
  { value: 'math', label: '数学', icon: '🧮' },
  { value: 'english', label: '英语', icon: '✏️' }
]

const filteredQuestions = computed(() => {
  if (currentSubject.value === 'all') {
    return questions.value
  }
  return questions.value.filter(q => q.subject === currentSubject.value)
})

const switchSubject = (subject) => {
  currentSubject.value = subject
}

const getSubjectLabel = (subject) => {
  const map = {
    chinese: '语文',
    math: '数学',
    english: '英语'
  }
  return map[subject] || subject
}

const formatDate = (dateStr) => {
  const date = new Date(dateStr)
  const now = new Date()
  const diff = now - date
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))

  if (days === 0) return '今天'
  if (days === 1) return '昨天'
  if (days < 7) return `${days}天前`
  return `${date.getMonth() + 1}/${date.getDate()}`
}

const loadWrongQuestions = async () => {
  loading.value = true
  try {
    const res = await api.get('/wrong-questions')
    questions.value = res.data.questions || []
  } catch (error) {
    ElMessage.error('加载错题失败')
  } finally {
    loading.value = false
  }
}

const openQuestionDetail = (question) => {
  selectedQuestion.value = question
  detailDialogVisible.value = true
}

const redoQuestion = async (question) => {
  detailDialogVisible.value = false

  // 根据科目跳转到相应的练习页面
  const routeMap = {
    chinese: '/chinese',
    math: '/math',
    english: '/english'
  }

  ElMessage.info('即将跳转到练习页面')
  // 这里可以添加跳转逻辑，可能需要传递题目ID等参数
}

const markAsMastered = async (question) => {
  try {
    await ElMessageBox.confirm(
      '确定已掌握这道题了吗？标记后将不再出现在错题本中。',
      '确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'success'
      }
    )

    await api.put(`/wrong-questions/${question.id}/master`)
    question.mastered = true
    ElMessage.success('已标记为掌握')

    // 延迟关闭弹窗
    setTimeout(() => {
      detailDialogVisible.value = false
      // 从列表中移除或更新
      loadWrongQuestions()
    }, 1500)
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('操作失败')
    }
  }
}

onMounted(() => {
  loadWrongQuestions()
})
</script>

<style scoped>
.wrong-questions-book {
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
}

.header-banner {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(10px);
  padding: 40px 20px;
  text-align: center;
  border-bottom: 1px solid rgba(0, 0, 0, 0.1);
}

.page-title {
  font-size: 42px;
  color: #333;
  margin: 0 0 10px 0;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.1);
}

.subtitle {
  color: #666;
  font-size: 18px;
  margin: 0;
}

.filter-bar {
  background: white;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  position: sticky;
  top: 0;
  z-index: 10;
}

.filter-tabs {
  display: flex;
  gap: 12px;
  max-width: 600px;
  margin: 0 auto;
  overflow-x: auto;
}

.filter-tab {
  flex: 1;
  min-width: 100px;
  padding: 16px 20px;
  background: #f5f5f5;
  border-radius: 12px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  border: 2px solid transparent;
}

.filter-tab:hover {
  background: #e8f4f8;
  transform: translateY(-2px);
}

.filter-tab.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-color: #667eea;
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.4);
}

.tab-icon {
  display: block;
  font-size: 28px;
  margin-bottom: 6px;
}

.tab-label {
  font-size: 14px;
  font-weight: bold;
}

.content-section {
  padding: 30px 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.empty-state {
  text-align: center;
  padding: 80px 20px;
}

.empty-icon {
  font-size: 80px;
  margin-bottom: 20px;
  opacity: 0.6;
}

.empty-text {
  font-size: 24px;
  color: #666;
  margin-bottom: 10px;
}

.empty-hint {
  font-size: 16px;
  color: #999;
}

.questions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 24px;
}

.question-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  border-left: 4px solid #ddd;
}

.question-card:hover {
  transform: translateY(-6px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.15);
}

.question-card.subject-chinese {
  border-left-color: #667eea;
}

.question-card.subject-math {
  border-left-color: #4facfe;
}

.question-card.subject-english {
  border-left-color: #11998e;
}

.question-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.subject-badge {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: bold;
}

.subject-badge.subject-chinese {
  background: #e8eaf6;
  color: #667eea;
}

.subject-badge.subject-math {
  background: #e3f2fd;
  color: #4facfe;
}

.subject-badge.subject-english {
  background: #e0f2f1;
  color: #11998e;
}

.question-date {
  font-size: 12px;
  color: #999;
}

.question-content {
  margin-bottom: 16px;
}

.question-text {
  font-size: 16px;
  color: #333;
  margin-bottom: 12px;
  line-height: 1.6;
}

.answer-comparison {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.answer-item {
  padding: 10px;
  border-radius: 8px;
  font-size: 14px;
}

.answer-item.wrong {
  background: #fef0f0;
  border-left: 3px solid #f56c6c;
}

.answer-item.correct {
  background: #f0f9ff;
  border-left: 3px solid #67c23a;
}

.answer-label {
  font-weight: bold;
  margin-right: 8px;
}

.answer-item.wrong .answer-label {
  color: #f56c6c;
}

.answer-item.correct .answer-label {
  color: #67c23a;
}

.answer-value {
  color: #333;
}

.question-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

/* 详情弹窗样式 */
.question-detail {
  padding: 20px;
}

.detail-header {
  text-align: center;
  margin-bottom: 24px;
}

.subject-badge-large {
  display: inline-block;
  padding: 8px 24px;
  border-radius: 16px;
  font-size: 16px;
  font-weight: bold;
}

.subject-badge-large.subject-chinese {
  background: #e8eaf6;
  color: #667eea;
}

.subject-badge-large.subject-math {
  background: #e3f2fd;
  color: #4facfe;
}

.subject-badge-large.subject-english {
  background: #e0f2f1;
  color: #11998e;
}

.detail-question {
  margin-bottom: 24px;
  padding: 20px;
  background: #f9f9f9;
  border-radius: 12px;
}

.detail-question h3 {
  margin: 0 0 12px 0;
  color: #667eea;
  font-size: 16px;
}

.question-text-large {
  font-size: 20px;
  color: #333;
  line-height: 1.8;
  margin: 0;
}

.detail-answers {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 24px;
}

.answer-block {
  padding: 16px;
  border-radius: 12px;
}

.answer-block.wrong {
  background: #fef0f0;
  border: 2px solid #f56c6c;
}

.answer-block.correct {
  background: #f0f9ff;
  border: 2px solid #67c23a;
}

.answer-block h4 {
  margin: 0 0 8px 0;
  font-size: 14px;
}

.answer-block.wrong h4 {
  color: #f56c6c;
}

.answer-block.correct h4 {
  color: #67c23a;
}

.answer-block p {
  margin: 0;
  font-size: 16px;
  color: #333;
}

.detail-explanation {
  padding: 16px;
  background: #fff9e6;
  border: 2px solid #ffd666;
  border-radius: 12px;
  margin-bottom: 24px;
}

.detail-explanation h4 {
  margin: 0 0 8px 0;
  color: #d48806;
  font-size: 14px;
}

.detail-explanation p {
  margin: 0;
  font-size: 16px;
  color: #333;
  line-height: 1.6;
}

.detail-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  flex-wrap: wrap;
}

@media (max-width: 768px) {
  .questions-grid {
    grid-template-columns: 1fr;
  }

  .detail-answers {
    grid-template-columns: 1fr;
  }

  .filter-tabs {
    gap: 8px;
  }

  .filter-tab {
    min-width: 70px;
    padding: 12px 16px;
  }

  .tab-icon {
    font-size: 24px;
  }

  .tab-label {
    font-size: 12px;
  }
}
</style>
