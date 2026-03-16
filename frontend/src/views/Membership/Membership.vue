<template>
  <div class="membership-page">
    <!-- 顶部标题 -->
    <header class="membership-header">
      <div class="header-content">
        <div class="title-section">
          <div class="gem-icon">💎</div>
          <h1>解锁会员权限</h1>
        </div>
        <p class="subtitle">升级会员，享受更多专属权益</p>
      </div>
    </header>

    <main class="membership-content">
      <!-- 会员套餐选择 -->
      <section class="plans-section">
        <h2 class="section-title">选择会员套餐</h2>
        <div class="plans-grid">
          <!-- 基础版 -->
          <div
            class="plan-card"
            :class="{ active: selectedPlan === 'basic' }"
            @click="selectPlan('basic')"
          >
            <div class="plan-badge">推荐</div>
            <div class="plan-header">
              <div class="plan-icon">🌟</div>
              <h3 class="plan-name">基础会员</h3>
            </div>
            <div class="plan-price">
              <div class="price-amount">¥19.9</div>
              <div class="price-period">/月</div>
            </div>
            <div class="plan-yearly">
              年付仅需 <span class="yearly-price">¥199</span>
              <div class="save-badge">省¥39</div>
            </div>
            <div class="plan-features">
              <div class="feature-item">
                <span class="feature-icon">✅</span>
                <span>无限学习时长</span>
              </div>
              <div class="feature-item">
                <span class="feature-icon">✅</span>
                <span>无限 AI 出题</span>
              </div>
              <div class="feature-item">
                <span class="feature-icon">✅</span>
                <span>详细学习报告</span>
              </div>
              <div class="feature-item">
                <span class="feature-icon">✅</span>
                <span>AI 基础诊断</span>
              </div>
              <div class="feature-item">
                <span class="feature-icon">✅</span>
                <span>无限 PK 对战</span>
              </div>
              <div class="feature-item">
                <span class="feature-icon">✅</span>
                <span>周一在线顾问</span>
              </div>
            </div>
            <el-button
              :type="selectedPlan === 'basic' ? 'primary' : 'default'"
              size="large"
              class="plan-button"
              @click="handlePurchase('basic')"
            >
              {{ selectedPlan === 'basic' ? '已选择' : '选择此套餐' }}
            </el-button>
          </div>

          <!-- 高级版 -->
          <div
            class="plan-card premium"
            :class="{ active: selectedPlan === 'premium' }"
            @click="selectPlan('premium')"
          >
            <div class="plan-badge hot">超值</div>
            <div class="plan-header">
              <div class="plan-icon">👑</div>
              <h3 class="plan-name">高级会员</h3>
            </div>
            <div class="plan-price">
              <div class="price-amount">¥49.9</div>
              <div class="price-period">/月</div>
            </div>
            <div class="plan-yearly">
              年付仅需 <span class="yearly-price">¥499</span>
              <div class="save-badge">省¥99</div>
            </div>
            <div class="plan-features">
              <div class="feature-item included">
                <span class="feature-icon">🎁</span>
                <span>包含所有基础会员权益</span>
              </div>
              <div class="feature-item">
                <span class="feature-icon">✅</span>
                <span>AI 深度诊断分析</span>
              </div>
              <div class="feature-item">
                <span class="feature-icon">✅</span>
                <span>智能错题巩固</span>
              </div>
              <div class="feature-item">
                <span class="feature-icon">✅</span>
                <span>全部宠物皮肤</span>
              </div>
              <div class="feature-item">
                <span class="feature-icon">✅</span>
                <span>7×24小时顾问</span>
              </div>
              <div class="feature-item">
                <span class="feature-icon">✅</span>
                <span>学习周报导出</span>
              </div>
              <div class="feature-item">
                <span class="feature-icon">✅</span>
                <span>专属称号徽章</span>
              </div>
            </div>
            <el-button
              type="primary"
              size="large"
              class="plan-button premium-btn"
              @click="handlePurchase('premium')"
            >
              {{ selectedPlan === 'premium' ? '已选择' : '选择此套餐' }}
            </el-button>
          </div>
        </div>
      </section>

      <!-- 免费试用 -->
      <section class="trial-section">
        <div class="trial-card">
          <div class="trial-icon">🎁</div>
          <div class="trial-content">
            <h3>7天免费试用</h3>
            <p>新用户可享受7天免费试用，体验全部会员功能</p>
          </div>
          <el-button type="success" size="large" @click="startTrial">
            立即试用
          </el-button>
        </div>
      </section>

      <!-- 权益对比 -->
      <section class="comparison-section">
        <h2 class="section-title">权益对比</h2>
        <div class="comparison-table">
          <table>
            <thead>
              <tr>
                <th>功能权益</th>
                <th>免费版</th>
                <th>基础会员</th>
                <th>高级会员</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="feature in features" :key="feature.name">
                <td class="feature-name">
                  <span class="icon">{{ feature.icon }}</span>
                  {{ feature.name }}
                </td>
                <td class="tier">
                  <span v-if="feature.free === 'full'">✅</span>
                  <span v-else-if="feature.free === 'limited'">⚠️ {{ feature.freeLimit }}</span>
                  <span v-else>❌</span>
                </td>
                <td class="tier basic">
                  <span v-if="feature.basic === 'full'">✅</span>
                  <span v-else-if="feature.basic === 'limited'">⚠️</span>
                  <span v-else>❌</span>
                </td>
                <td class="tier premium">
                  <span v-if="feature.premium === 'full'">✅</span>
                  <span v-else-if="feature.premium === 'limited'">⚠️</span>
                  <span v-else>❌</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 常见问题 -->
      <section class="faq-section">
        <h2 class="section-title">常见问题</h2>
        <div class="faq-list">
          <div
            class="faq-item"
            v-for="(faq, index) in faqs"
            :key="index"
            @click="toggleFaq(index)"
          >
            <div class="faq-question">
              <span>{{ faq.question }}</span>
              <el-icon class="faq-icon" :class="{ active: expandedFaq === index }">
                <ArrowDown />
              </el-icon>
            </div>
            <transition name="faq">
              <div v-show="expandedFaq === index" class="faq-answer">
                {{ faq.answer }}
              </div>
            </transition>
          </div>
        </div>
      </section>
    </main>

    <!-- 购买确认弹窗 -->
    <el-dialog v-model="showPurchaseDialog" title="确认购买" width="500px">
      <div class="purchase-summary">
        <div class="summary-item">
          <span class="label">选择套餐</span>
          <span class="value">{{ getPlanName(selectedPlan) }}</span>
        </div>
        <div class="summary-item">
          <span class="label">付费周期</span>
          <el-radio-group v-model="paymentPeriod">
            <el-radio value="monthly">月付</el-radio>
            <el-radio value="yearly">年付</el-radio>
          </el-radio-group>
        </div>
        <div class="summary-item total">
          <span class="label">应付金额</span>
          <span class="price">¥{{ calculatePrice() }}</span>
        </div>
        <div class="discount-info" v-if="paymentPeriod === 'yearly'">
          <el-icon><SuccessFilled /></el-icon>
          年付可节省 ¥{{ calculateSavings() }}
        </div>
      </div>
      <template #footer>
        <el-button @click="showPurchaseDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmPurchase" :loading="purchasing">
          确认支付
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowDown, SuccessFilled } from '@element-plus/icons-vue'
import request from '../../api/request'

const router = useRouter()

// 响应式数据
const selectedPlan = ref('basic')
const paymentPeriod = ref('monthly')
const showPurchaseDialog = ref(false)
const purchasing = ref(false)
const expandedFaq = ref(null)

// 功能对比数据
const features = [
  {
    name: '每日学习时长',
    icon: '⏱️',
    free: 'limited',
    freeLimit: '30分钟',
    basic: 'full',
    premium: 'full'
  },
  {
    name: 'AI 智能出题',
    icon: '🤖',
    free: 'limited',
    freeLimit: '10题/天',
    basic: 'full',
    premium: 'full'
  },
  {
    name: '学习报告',
    icon: '📊',
    free: 'limited',
    freeLimit: '基础报告',
    basic: 'full',
    premium: 'full'
  },
  {
    name: 'AI 诊断分析',
    icon: '🔍',
    free: 'no',
    basic: 'limited',
    premium: 'full'
  },
  {
    name: 'PK 对战次数',
    icon: '⚔️',
    free: 'limited',
    freeLimit: '3次/天',
    basic: 'full',
    premium: 'full'
  },
  {
    name: '宠物皮肤',
    icon: '🎨',
    free: 'limited',
    freeLimit: '3款',
    basic: 'limited',
    premium: 'full'
  },
  {
    name: '在线顾问',
    icon: '💬',
    free: 'no',
    basic: 'limited',
    basicLimit: '工作日',
    premium: 'full',
    premiumLimit: '7×24'
  },
  {
    name: '周报导出',
    icon: '📑',
    free: 'no',
    basic: 'no',
    premium: 'full'
  },
  {
    name: '专属称号',
    icon: '🏅',
    free: 'no',
    basic: 'no',
    premium: 'full'
  }
]

// 常见问题
const faqs = [
  {
    question: '会员到期后会自动续费吗？',
    answer: '不会，会员到期后需要手动续费。我们会提前7天通知您会员即将到期。'
  },
  {
    question: '可以退款吗？',
    answer: '购买后7天内，如对服务不满意，可以申请全额退款。'
  },
  {
    question: '基础会员和高级会员有什么区别？',
    answer: '高级会员包含所有基础会员权益，还额外提供AI深度诊断、错题巩固、全部皮肤、7×24小时顾问等高级功能。'
  },
  {
    question: '免费试用需要绑定支付方式吗？',
    answer: '不需要，免费试用期间无需绑定任何支付方式，试用期结束后可选择购买或放弃。'
  },
  {
    question: '可以多个设备同时使用吗？',
    answer: '一个账号支持2个设备同时登录，手机和平板可以同时使用。'
  }
]

// 选择套餐
const selectPlan = (plan) => {
  selectedPlan.value = plan
}

// 获取套餐名称
const getPlanName = (plan) => {
  const names = {
    basic: '基础会员',
    premium: '高级会员'
  }
  return names[plan] || ''
}

// 计算价格
const calculatePrice = () => {
  const prices = {
    basic: { monthly: 19.9, yearly: 199 },
    premium: { monthly: 49.9, yearly: 499 }
  }
  return prices[selectedPlan.value][paymentPeriod.value]
}

// 计算节省金额
const calculateSavings = () => {
  const monthlyPrice = calculatePrice() / 12
  const yearlyPrice = calculatePrice()
  return Math.round(monthlyPrice * 12 - yearlyPrice)
}

// 处理购买
const handlePurchase = (plan) => {
  if (selectedPlan.value === plan) {
    showPurchaseDialog.value = true
  } else {
    selectedPlan.value = plan
    showPurchaseDialog.value = true
  }
}

// 确认购买
const confirmPurchase = async () => {
  purchasing.value = true
  try {
    const res = await request.post('/membership/purchase', {
      plan: selectedPlan.value,
      period: paymentPeriod.value
    })

    ElMessage.success('购买成功！')
    showPurchaseDialog.value = false

    // 跳转到支付页面或显示支付成功
    if (res.paymentUrl) {
      window.location.href = res.paymentUrl
    } else {
      ElMessageBox.alert('会员已激活，享受专属权益！', '购买成功', {
        confirmButtonText: '确定',
        callback: () => {
          router.push('/')
        }
      })
    }
  } catch (error) {
    ElMessage.error('购买失败，请重试')
  } finally {
    purchasing.value = false
  }
}

// 开始试用
const startTrial = async () => {
  try {
    await request.post('/membership/trial')
    ElMessage.success('试用已开启！')
    router.push('/')
  } catch (error) {
    ElMessage.error('开启试用失败，可能已经试用过')
  }
}

// 切换FAQ展开状态
const toggleFaq = (index) => {
  expandedFaq.value = expandedFaq.value === index ? null : index
}
</script>

<style scoped>
.membership-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #B9F6FF 0%, #722ED1 100%);
  padding-bottom: 40px;
}

/* 头部 */
.membership-header {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  padding: 40px 0;
  text-align: center;
}

.header-content {
  max-width: 1000px;
  margin: 0 auto;
  padding: 0 24px;
}

.title-section {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-bottom: 16px;
}

.gem-icon {
  font-size: 64px;
  animation: sparkle 2s infinite;
}

@keyframes sparkle {
  0%, 100% { transform: scale(1) rotate(0deg); }
  25% { transform: scale(1.1) rotate(5deg); }
  75% { transform: scale(1.1) rotate(-5deg); }
}

.title-section h1 {
  font-size: 48px;
  color: white;
  margin: 0;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
}

.subtitle {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.9);
  margin: 0;
}

/* 主内容 */
.membership-content {
  max-width: 1000px;
  margin: 0 auto;
  padding: 24px;
}

.section-title {
  font-size: 28px;
  color: white;
  text-align: center;
  margin: 0 0 32px 0;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
}

/* 套餐选择 */
.plans-section {
  margin-bottom: 48px;
}

.plans-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24px;
  margin-bottom: 32px;
}

.plan-card {
  background: white;
  border-radius: 20px;
  padding: 32px;
  position: relative;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
  border: 3px solid transparent;
}

.plan-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.2);
}

.plan-card.active {
  border-color: #722ED1;
}

.plan-card.premium {
  background: linear-gradient(135deg, #722ED1 0%, #531dab 100%);
  color: white;
}

.plan-card.premium .plan-name,
.plan-card.premium .price-amount,
.plan-card.premium .feature-item {
  color: white;
}

.plan-badge {
  position: absolute;
  top: 20px;
  right: 20px;
  background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
  color: white;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: bold;
}

.plan-badge.hot {
  background: linear-gradient(135deg, #f56c6c 0%, #f78989 100%);
}

.plan-header {
  text-align: center;
  margin-bottom: 24px;
}

.plan-icon {
  font-size: 48px;
  margin-bottom: 12px;
}

.plan-name {
  font-size: 24px;
  font-weight: bold;
  margin: 0;
  color: #333;
}

.plan-price {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 8px;
  margin-bottom: 16px;
}

.price-amount {
  font-size: 36px;
  font-weight: bold;
  color: #722ED1;
}

.price-period {
  font-size: 16px;
  color: #999;
}

.plan-card.premium .price-period {
  color: rgba(255, 255, 255, 0.7);
}

.plan-yearly {
  text-align: center;
  margin-bottom: 24px;
  font-size: 14px;
  color: #666;
}

.yearly-price {
  font-size: 18px;
  font-weight: bold;
  color: #FFD700;
}

.save-badge {
  display: inline-block;
  margin-left: 8px;
  background: #67c23a;
  color: white;
  padding: 2px 8px;
  border-radius: 8px;
  font-size: 12px;
}

.plan-features {
  margin-bottom: 24px;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #f0f0f0;
  color: #333;
}

.feature-item:last-child {
  border-bottom: none;
}

.feature-item.included {
  background: linear-gradient(135deg, rgba(114, 46, 209, 0.1) 0%, rgba(83, 29, 171, 0.1) 100%);
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 8px;
  font-weight: bold;
}

.feature-icon {
  font-size: 20px;
  flex-shrink: 0;
}

.plan-button {
  width: 100%;
  height: 48px;
  font-size: 16px;
  font-weight: bold;
}

.premium-btn {
  background: white;
  color: #722ED1;
  border: none;
}

.premium-btn:hover {
  background: #f0f0f0;
}

/* 免费试用 */
.trial-section {
  margin-bottom: 48px;
}

.trial-card {
  background: linear-gradient(135deg, #67c23a 0%, #85ce61 100%);
  border-radius: 20px;
  padding: 32px;
  display: flex;
  align-items: center;
  gap: 24px;
  box-shadow: 0 8px 30px rgba(103, 194, 58, 0.3);
}

.trial-icon {
  font-size: 64px;
}

.trial-content {
  flex: 1;
}

.trial-content h3 {
  font-size: 24px;
  color: white;
  margin: 0 0 8px 0;
}

.trial-content p {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.9);
  margin: 0;
}

/* 权益对比 */
.comparison-section {
  margin-bottom: 48px;
}

.comparison-table {
  background: white;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
}

.comparison-table table {
  width: 100%;
  border-collapse: collapse;
}

.comparison-table th,
.comparison-table td {
  padding: 16px;
  text-align: center;
  border-bottom: 1px solid #f0f0f0;
}

.comparison-table th {
  background: #f5f7fa;
  font-weight: bold;
  color: #333;
}

.comparison-table th:first-child {
  text-align: left;
  background: linear-gradient(135deg, #722ED1 0%, #531dab 100%);
  color: white;
}

.feature-name {
  text-align: left;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
}

.feature-name .icon {
  font-size: 20px;
}

.tier {
  font-size: 18px;
}

.tier.basic {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%);
}

.tier.premium {
  background: linear-gradient(135deg, rgba(114, 46, 209, 0.1) 0%, rgba(83, 29, 171, 0.1) 100%);
}

/* 常见问题 */
.faq-section {
  margin-bottom: 48px;
}

.faq-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.faq-item {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s ease;
}

.faq-item:hover {
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
}

.faq-question {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  font-weight: 600;
  color: #333;
}

.faq-icon {
  transition: transform 0.3s ease;
}

.faq-icon.active {
  transform: rotate(180deg);
}

.faq-answer {
  padding: 0 20px 20px 20px;
  color: #666;
  line-height: 1.6;
}

.faq-enter-active,
.faq-leave-active {
  transition: all 0.3s ease;
}

.faq-enter-from,
.faq-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

/* 购买确认弹窗 */
.purchase-summary {
  padding: 20px;
}

.summary-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 0;
  border-bottom: 1px solid #f0f0f0;
}

.summary-item:last-child {
  border-bottom: none;
}

.summary-item .label {
  font-weight: 600;
  color: #333;
}

.summary-item .value {
  color: #666;
}

.summary-item.total {
  background: #f5f7fa;
  margin: 0 -20px;
  padding: 20px;
  border-radius: 8px;
}

.summary-item.total .price {
  font-size: 28px;
  font-weight: bold;
  color: #722ED1;
}

.discount-info {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 16px;
  color: #67c23a;
  font-weight: 600;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .title-section h1 {
    font-size: 32px;
  }

  .plans-grid {
    grid-template-columns: 1fr;
  }

  .trial-card {
    flex-direction: column;
    text-align: center;
  }

  .comparison-table {
    overflow-x: auto;
  }

  .comparison-table table {
    min-width: 600px;
  }
}
</style>