import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Workout, CreateWorkoutDto, UpdateWorkoutDto, DateRange } from '@/services/types'
import { api } from '@/services/api'

export const useWorkoutsStore = defineStore('workouts', () => {
  const workouts = ref<Workout[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  const sortedWorkouts = computed(() => {
    return [...workouts.value].sort((a, b) =>
      new Date(b.date).getTime() - new Date(a.date).getTime()
    )
  })

  const workoutsByDate = computed(() => {
    const map = new Map<string, Workout[]>()
    workouts.value.forEach(w => {
      const date = w.date.split('T')[0] as string
      const existing = map.get(date) || []
      map.set(date, [...existing, w])
    })
    return map
  })

  const thisWeekWorkouts = computed(() => {
    const now = new Date()
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    return workouts.value.filter(w => new Date(w.date) >= weekAgo)
  })

  async function fetchWorkouts(params?: { start?: string; end?: string; type?: string }) {
    try {
      isLoading.value = true
      error.value = null
      workouts.value = await api.getWorkouts(params)
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取运动记录失败'
    } finally {
      isLoading.value = false
    }
  }

  async function fetchWorkout(id: number): Promise<Workout | null> {
    try {
      isLoading.value = true
      error.value = null
      const workout = await api.getWorkout(id)
      const index = workouts.value.findIndex(w => w.id === id)
      if (index !== -1) {
        workouts.value[index] = workout
      }
      return workout
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取运动详情失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  async function addWorkout(workout: CreateWorkoutDto): Promise<Workout | null> {
    try {
      isLoading.value = true
      error.value = null
      const newWorkout = await api.createWorkout(workout)
      workouts.value = [newWorkout, ...workouts.value]
      return newWorkout
    } catch (e) {
      error.value = e instanceof Error ? e.message : '添加运动记录失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  async function updateWorkout(id: number, data: UpdateWorkoutDto): Promise<Workout | null> {
    try {
      isLoading.value = true
      error.value = null
      const updated = await api.updateWorkout(id, data)
      workouts.value = workouts.value.map(w => w.id === id ? updated : w)
      return updated
    } catch (e) {
      error.value = e instanceof Error ? e.message : '更新运动记录失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  async function deleteWorkout(id: number): Promise<boolean> {
    try {
      isLoading.value = true
      error.value = null
      await api.deleteWorkout(id)
      workouts.value = workouts.value.filter(w => w.id !== id)
      return true
    } catch (e) {
      error.value = e instanceof Error ? e.message : '删除运动记录失败'
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function fetchStats(dateRange: DateRange) {
    try {
      isLoading.value = true
      error.value = null
      return await api.getStats(dateRange)
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取统计数据失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  return {
    workouts,
    sortedWorkouts,
    workoutsByDate,
    thisWeekWorkouts,
    isLoading,
    error,
    fetchWorkouts,
    fetchWorkout,
    addWorkout,
    updateWorkout,
    deleteWorkout,
    fetchStats,
  }
})
