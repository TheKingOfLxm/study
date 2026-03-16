import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('../views/Home.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/Login.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('../views/Register.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/chinese',
    name: 'chinese',
    component: () => import('../views/Chinese/ChineseHome.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/math',
    name: 'math',
    component: () => import('../views/Math/MathHome.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/english',
    name: 'english',
    component: () => import('../views/English/EnglishHome.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/profile',
    name: 'profile',
    component: () => import('../views/Profile/ProfileHome.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/wrong-questions',
    name: 'wrong-questions',
    component: () => import('../views/WrongQuestionsBook.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/component-demo',
    name: 'component-demo',
    component: () => import('../views/ComponentDemo.vue'),
    meta: { requiresAuth: false }
  },
  // P0 功能路由
  {
    path: '/parent/dashboard',
    name: 'parent-dashboard',
    component: () => import('../views/Parent/Dashboard.vue'),
    meta: { requiresAuth: true, role: 'parent' }
  },
  {
    path: '/ranking',
    name: 'ranking',
    component: () => import('../views/Ranking/RankingList.vue'),
    meta: { requiresAuth: true }
  },
  // P1 功能路由
  {
    path: '/pk/lobby',
    name: 'pk-lobby',
    component: () => import('../views/PKBattle/PKBattleLobby.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/pk/battle',
    name: 'pk-battle',
    component: () => import('../views/PKBattle/PKBattleArena.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/pk/record',
    name: 'pk-record',
    component: () => import('../views/PKBattle/PKRecord.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/membership',
    name: 'membership',
    component: () => import('../views/Membership/Membership.vue'),
    meta: { requiresAuth: false }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')

  if (to.meta.requiresAuth && !token) {
    next('/login')
  } else if (to.meta.role === 'parent') {
    // 家长端页面可以访问，实际权限在后端验证
    next()
  } else {
    next()
  }
})

export default router
