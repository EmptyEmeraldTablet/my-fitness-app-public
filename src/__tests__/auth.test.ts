import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAuthStore } from '@/stores/auth'

describe('auth store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('initial state is not authenticated', () => {
    const store = useAuthStore()
    expect(store.isAuthenticated).toBe(false)
    expect(store.isLoading).toBe(false)
    expect(store.error).toBe(null)
  })

  it('initAuth restores token from localStorage', () => {
    localStorage.setItem('auth_token', 'saved-token')
    const store = useAuthStore()
    
    store.initAuth()
    
    expect(store.isAuthenticated).toBe(true)
    expect(store.token).toBe('saved-token')
  })

  it('initAuth does nothing when no token', () => {
    const store = useAuthStore()
    
    store.initAuth()
    
    expect(store.isAuthenticated).toBe(false)
  })

  it('logout clears auth state', async () => {
    const store = useAuthStore()
    store.token = 'test-token'
    store.isAuthenticated = true
    
    await store.logout()
    
    expect(store.isAuthenticated).toBe(false)
    expect(store.token).toBe(null)
  })
})
