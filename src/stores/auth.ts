import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '@/services/api'

export const useAuthStore = defineStore('auth', () => {
  const isAuthenticated = ref(false)
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const token = ref<string | null>(null)

  function getToken(): string | null {
    return token.value || localStorage.getItem('auth_token')
  }

  async function checkAuth() {
    try {
      isLoading.value = true
      const result = await api.checkAuth()
      isAuthenticated.value = result.authenticated
    } catch (e) {
      isAuthenticated.value = false
    } finally {
      isLoading.value = false
    }
  }

  async function login(password: string, rememberMe: boolean = false) {
    try {
      isLoading.value = true
      error.value = null
      const result = await api.login(password, rememberMe)
      if (result.success) {
        isAuthenticated.value = true
        if (result.token) {
          token.value = result.token
          localStorage.setItem('auth_token', result.token)
        }
        return true
      } else {
        error.value = result.message || '登录失败'
        return false
      }
    } catch (e) {
      error.value = e instanceof Error ? e.message : '登录失败'
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function logout() {
    try {
      await api.logout()
    } catch (e) {
      console.error('Logout error:', e)
    } finally {
      isAuthenticated.value = false
      token.value = null
      localStorage.removeItem('auth_token')
    }
  }

  function initAuth() {
    const savedToken = localStorage.getItem('auth_token')
    if (savedToken) {
      token.value = savedToken
      isAuthenticated.value = true
    }
  }

  return {
    isAuthenticated,
    isLoading,
    error,
    token,
    getToken,
    checkAuth,
    login,
    logout,
    initAuth,
  }
})
