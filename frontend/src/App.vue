<template>
  <div id="app">
    <router-view />
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useUserStore } from './stores/user'
import request from './api/request'

const userStore = useUserStore()

onMounted(async () => {
  // Check if user has a saved token
  const token = localStorage.getItem('token')
  if (token && !userStore.user) {
    // Fetch user data
    try {
      const res = await request.get('/auth/me')
      userStore.setUser(res.user)
    } catch (error) {
      console.error('Token验证失败:', error)
      // Clear invalid token
      localStorage.removeItem('token')
      userStore.setToken('')
    }
  }
})
</script>

<style>
#app {
  min-height: 100vh;
}
</style>
