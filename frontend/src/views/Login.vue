<template>
  <div class="login-container">
    <div class="login-card card">
      <div class="logo-section">
        <div class="logo-wrapper">
          <svg class="logo" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#667eea"/>
                <stop offset="100%" stop-color="#764ba2"/>
              </linearGradient>
            </defs>
            <circle cx="50" cy="50" r="45" fill="url(#logoGradient)"/>
            <text x="50" y="68" font-size="45" text-anchor="middle">🐉</text>
          </svg>
        </div>
        <h1 class="title">学霸小助手</h1>
        <p class="subtitle">让学习像玩游戏一样有趣！</p>
      </div>

      <el-form :model="form" :rules="rules" ref="formRef" @submit.prevent="handleLogin">
        <el-form-item prop="username">
          <el-input
            v-model="form.username"
            placeholder="请输入用户名"
            size="large"
            :prefix-icon="User"
          />
        </el-form-item>

        <el-form-item prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入密码"
            size="large"
            :prefix-icon="Lock"
            show-password
            @keyup.enter="handleLogin"
          />
        </el-form-item>

        <el-button
          type="primary"
          size="large"
          class="login-btn"
          :loading="loading"
          @click="handleLogin"
        >
          登录
        </el-button>

        <div class="footer-links">
          <span>还没有账号？</span>
          <router-link to="/register" class="link">立即注册</router-link>
        </div>
      </el-form>
    </div>

    <!-- 装饰元素 -->
    <div class="decoration dragon-1">🐉</div>
    <div class="decoration dragon-2">📚</div>
    <div class="decoration dragon-3">✨</div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import { useUserStore } from '../stores/user'
import request from '../api/request'

const router = useRouter()
const userStore = useUserStore()

const formRef = ref()
const loading = ref(false)

const form = reactive({
  username: '',
  password: ''
})

const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' }
  ]
}

const handleLogin = async () => {
  if (!formRef.value) {
    console.error('表单引用不存在')
    ElMessage.error('表单初始化失败，请刷新页面重试')
    return
  }

  try {
    await formRef.value.validate()
  } catch (error) {
    console.error('表单验证失败:', error)
    return
  }

  loading.value = true

  try {
    const res = await request.post('/auth/login', {
      username: form.username,
      password: form.password
    })

    if (!res || !res.token) {
      throw new Error('登录响应格式错误')
    }

    userStore.setToken(res.token)
    userStore.setUser(res.user)

    ElMessage.success(res.message || '登录成功')
    
    // 延迟跳转，确保状态已保存
    setTimeout(() => {
      router.push('/')
    }, 100)
  } catch (error) {
    console.error('登录失败:', error)
    // Error already handled by request interceptor
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  position: relative;
  overflow: hidden;
}

.login-card {
  width: 400px;
  padding: 40px;
  z-index: 1;
}

.logo-section {
  text-align: center;
  margin-bottom: 32px;
}

.logo {
  width: 80px;
  height: 80px;
  margin-bottom: 16px;
}

.title {
  font-size: 28px;
  font-weight: bold;
  color: #333;
  margin-bottom: 8px;
}

.subtitle {
  color: #999;
  font-size: 14px;
}

.login-btn {
  width: 100%;
  margin-top: 16px;
  height: 48px;
  font-size: 18px;
}

.footer-links {
  text-align: center;
  margin-top: 24px;
  color: #666;
}

.link {
  color: var(--el-color-primary);
  text-decoration: none;
  margin-left: 8px;
}

.link:hover {
  text-decoration: underline;
}

.decoration {
  position: absolute;
  font-size: 48px;
  opacity: 0.3;
  animation: float 3s ease-in-out infinite;
}

.dragon-1 {
  top: 10%;
  left: 10%;
  animation-delay: 0s;
}

.dragon-2 {
  top: 20%;
  right: 15%;
  animation-delay: 1s;
}

.dragon-3 {
  bottom: 20%;
  left: 20%;
  animation-delay: 2s;
}

@keyframes float {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-20px);
  }
}
</style>
