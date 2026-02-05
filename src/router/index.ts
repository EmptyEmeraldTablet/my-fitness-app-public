import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import Dashboard from '../views/Dashboard.vue'
import LoginView from '../views/LoginView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'dashboard',
      component: Dashboard,
      meta: { requiresAuth: true },
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView,
    },
  ],
})

router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  
  if (to.meta.requiresAuth) {
    // 首先从本地存储初始化认证状态
    authStore.initAuth()
    
    // 如果本地有 token，验证其是否有效
    if (authStore.isAuthenticated) {
      try {
        await authStore.checkAuth()
        if (!authStore.isAuthenticated) {
          // Token 无效，重定向到登录页
          return next({ name: 'login', query: { redirect: to.fullPath } })
        }
      } catch (e) {
        console.error('Auth check failed:', e)
        // 验证失败，重定向到登录页
        authStore.isAuthenticated = false
        return next({ name: 'login', query: { redirect: to.fullPath } })
      }
    } else {
      // 没有 token，重定向到登录页
      return next({ name: 'login', query: { redirect: to.fullPath } })
    }
  }
  
  // 如果已登录且访问登录页，重定向到 dashboard
  if (to.name === 'login' && authStore.isAuthenticated) {
    return next({ name: 'dashboard' })
  }
  
  next()
})

export default router
