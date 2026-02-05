import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { RestDay, CreateRestDayDto } from '@/services/types'
import { api } from '@/services/api'

export const useRestDaysStore = defineStore('restdays', () => {
  const restDays = ref<RestDay[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  const sortedRestDays = computed(() => {
    return [...restDays.value].sort((a, b) => a.date.localeCompare(b.date))
  })

  function isRestDay(date: string): boolean {
    const d = new Date(date)
    return restDays.value.some(rest => {
      if (rest.date === date) return true
      
      if (rest.isRecurring && rest.recurringPattern) {
        if (rest.recurringPattern.type === 'weekly') {
          return d.getDay() === rest.recurringPattern.value
        }
        if (rest.recurringPattern.type === 'monthly') {
          return d.getDate() === rest.recurringPattern.value
        }
      }
      return false
    })
  }

  function getRestDayByDate(date: string): RestDay | undefined {
    return restDays.value.find(r => r.date === date)
  }

  async function fetchRestDays(params?: { start?: string; end?: string }) {
    try {
      isLoading.value = true
      error.value = null
      restDays.value = await api.getRestDays(params?.start, params?.end)
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取休息日失败'
    } finally {
      isLoading.value = false
    }
  }

  async function addRestDay(data: CreateRestDayDto): Promise<RestDay | null> {
    try {
      isLoading.value = true
      error.value = null
      const newRestDay = await api.createRestDay(data)
      restDays.value.push(newRestDay)
      return newRestDay
    } catch (e) {
      error.value = e instanceof Error ? e.message : '添加休息日失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  async function deleteRestDay(id: number): Promise<boolean> {
    try {
      isLoading.value = true
      error.value = null
      await api.deleteRestDay(id)
      restDays.value = restDays.value.filter(r => r.id !== id)
      return true
    } catch (e) {
      error.value = e instanceof Error ? e.message : '删除休息日失败'
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function updateRestDay(id: number, data: CreateRestDayDto): Promise<RestDay | null> {
    try {
      isLoading.value = true
      error.value = null
      const updated = await api.updateRestDay(id, data)
      const index = restDays.value.findIndex(r => r.id === id)
      if (index !== -1) {
        restDays.value[index] = updated
      }
      return updated
    } catch (e) {
      error.value = e instanceof Error ? e.message : '更新休息日失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  async function checkRestDay(date: string): Promise<{ isRestDay: boolean; restDay?: RestDay }> {
    try {
      return await api.checkRestDay(date)
    } catch (e) {
      console.error('检查休息日失败:', e)
      return { isRestDay: isRestDay(date) }
    }
  }

  return {
    restDays,
    sortedRestDays,
    isLoading,
    error,
    isRestDay,
    getRestDayByDate,
    fetchRestDays,
    addRestDay,
    updateRestDay,
    deleteRestDay,
    checkRestDay,
  }
})
