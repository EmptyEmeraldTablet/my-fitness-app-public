import { computed } from 'vue'
import { useWorkoutsStore } from '@/stores/workouts'
import { useWorkoutTypesStore } from '@/stores/workoutTypes'
import { WORKOUT_TYPES, type WorkoutType } from '@/services/types'

interface Stats {
  workouts: number
  duration: number
  calories: number
  avgIntensity: number
  activeDays: number
}

interface TypeCount {
  id: string
  name: string
  icon: string
  color: string
  count: number
}

export function useStats() {
  const workoutsStore = useWorkoutsStore()
  const workoutTypesStore = useWorkoutTypesStore()

  const thisMonthWorkouts = computed(() => {
    const now = new Date()
    return workoutsStore.workouts.filter(w => {
      const date = new Date(w.date)
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()
    })
  })

  const stats = computed((): Stats => {
    const thisMonth = thisMonthWorkouts.value

    const totalDuration = thisMonth.reduce((sum, w) => sum + w.duration, 0)

    const totalCalories = thisMonth.reduce((sum, w) => {
      if (w.calories) return sum + w.calories
      
      // 获取类型信息以获得类别
      const typeInfo = workoutTypesStore.getTypeInfo(w.workout_type_id, w.type)
      
      // 使用统一的卡路里计算函数
      const categoryMETValues: Record<string, number> = {
        cardio: 8.0,
        strength: 5.5,
        flexibility: 3.5,
        sports: 7.0,
      }
      
      const met = categoryMETValues[typeInfo.category] || 6.0
      const weight = 70
      const intensityMultiplier = w.intensity / 3
      const calories = Math.round(met * weight * (w.duration / 60) * intensityMultiplier)
      
      return sum + calories
    }, 0)

    const avgIntensity = thisMonth.length > 0
      ? Math.round(thisMonth.reduce((sum, w) => sum + w.intensity, 0) / thisMonth.length * 10) / 10
      : 0

    return {
      workouts: thisMonth.length,
      duration: totalDuration,
      calories: totalCalories,
      avgIntensity,
      activeDays: new Set(thisMonth.map(w => w.date.split('T')[0])).size,
    }
  })

  const typeDistribution = computed((): TypeCount[] => {
    const counts: Record<number, number> = {}
    workoutsStore.workouts.forEach(w => {
      const typeId = w.workout_type_id || workoutTypesStore.getTypeByLegacyId(w.type)?.id || 0
      counts[typeId] = (counts[typeId] || 0) + 1
    })

    const allTypes = workoutTypesStore.allTypes.length > 0
      ? workoutTypesStore.allTypes
      : WORKOUT_TYPES

    return allTypes
      .map(t => ({
        id: t.id.toString(),
        name: t.name,
        icon: t.icon,
        color: t.color,
        count: counts[t.id as number] || 0,
      }))
      .filter(t => t.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
  })

  const weeklyProgress = computed(() => {
    const now = new Date()
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

    const thisWeek = workoutsStore.workouts.filter(w => new Date(w.date) >= weekAgo)
    const lastWeekStart = new Date(weekAgo.getTime() - 7 * 24 * 60 * 60 * 1000)
    const lastWeek = workoutsStore.workouts.filter(
      w => new Date(w.date) >= lastWeekStart && new Date(w.date) < weekAgo
    )

    return {
      thisWeek: thisWeek.length,
      lastWeek: lastWeek.length,
      change: lastWeek.length > 0
        ? Math.round((thisWeek.length - lastWeek.length) / lastWeek.length * 100)
        : 0,
    }
  })

  return {
    thisMonthWorkouts,
    stats,
    typeDistribution,
    weeklyProgress,
  }
}
