import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useUserStore = defineStore('user', () => {
  const user = ref(null)
  const token = ref(localStorage.getItem('token') || '')
  const pet = ref(null)

  const isLoggedIn = computed(() => !!token.value)
  const level = computed(() => user.value?.level || 1)
  const exp = computed(() => user.value?.exp || 0)
  const points = computed(() => user.value?.total_points || 0)

  function setUser(userData) {
    user.value = userData
    if (userData.pet) {
      pet.value = userData.pet
    }
  }

  function setToken(newToken) {
    token.value = newToken
    if (newToken) {
      localStorage.setItem('token', newToken)
    } else {
      localStorage.removeItem('token')
    }
  }

  function updatePet(petData) {
    pet.value = { ...pet.value, ...petData }
  }

  function addExp(amount) {
    if (user.value) {
      user.value.exp += amount
      // 检查升级
      checkLevelUp()
    }
  }

  function addPoints(amount) {
    if (user.value) {
      user.value.total_points += amount
    }
  }

  function checkLevelUp() {
    const levelConfig = {
      1: { exp: 0 },
      2: { exp: 20 },
      3: { exp: 50 },
      4: { exp: 80 },
      5: { exp: 100 },
      10: { exp: 500 },
      15: { exp: 1500 },
      20: { exp: 3000 },
      25: { exp: 6000 },
      30: { exp: 10000 }
    }

    const currentLevel = user.value.level
    const nextLevelExp = levelConfig[currentLevel + 1]?.exp || (levelConfig[currentLevel].exp * 2)

    if (user.value.exp >= nextLevelExp) {
      user.value.level += 1
      return { levelUp: true, newLevel: user.value.level }
    }

    return { levelUp: false }
  }

  function logout() {
    user.value = null
    token.value = ''
    pet.value = null
    localStorage.removeItem('token')
  }

  return {
    user,
    token,
    pet,
    isLoggedIn,
    level,
    exp,
    points,
    setUser,
    setToken,
    updatePet,
    addExp,
    addPoints,
    checkLevelUp,
    logout
  }
})
