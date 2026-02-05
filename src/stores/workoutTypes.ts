import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { WorkoutTypeItem, CreateWorkoutTypeDto, UpdateWorkoutTypeDto, WorkoutTypeDefinition } from '@/services/types'
import { WORKOUT_TYPES } from '@/services/types'
import { api } from '@/services/api'

// 辅助函数：兼容 is_custom 和 isCustom 两种命名
function getIsCustom(t: WorkoutTypeItem): boolean {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const item = t as any
  if (typeof item.is_custom !== 'undefined') {
    return Number(item.is_custom) === 1
  }
  if (typeof item.isCustom !== 'undefined') {
    return item.isCustom === true || item.isCustom === 1
  }
  return false
}

// 辅助函数：兼容 sort_order 和 sortOrder 两种命名
function getSortOrder(t: WorkoutTypeItem): number {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const item = t as any
  return item.sort_order ?? item.sortOrder ?? 0
}

export const useWorkoutTypesStore = defineStore('workoutTypes', () => {
  const workoutTypes = ref<WorkoutTypeItem[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  const defaultTypes = computed(() => {
    const result = workoutTypes.value.filter(t => !getIsCustom(t))
    // console.log('[DEBUG] defaultTypes computed:', result.length, 'items')
    return result
  })

  const customTypes = computed(() => {
    const result = workoutTypes.value.filter(t => getIsCustom(t))
    // console.log('[DEBUG] customTypes computed:', result.length, 'items')
    return result
  })

  const allTypes = computed(() => {
    return [...workoutTypes.value].sort((a, b) => getSortOrder(a) - getSortOrder(b))
  })

  function getTypeById(id: number): WorkoutTypeItem | undefined {
    return workoutTypes.value.find(t => t.id === id)
  }

  function getTypeByLegacyId(legacyId: string): WorkoutTypeItem | undefined {
    const legacyMapping: Record<string, number> = {
      running: 1,
      cycling: 2,
      swimming: 3,
      walking: 4,
      hiit: 5,
      strength: 6,
      yoga: 7,
      other: 8,
    }
    const numericId = legacyMapping[legacyId]
    if (numericId) {
      return workoutTypes.value.find(t => t.id === numericId)
    }
    return undefined
  }

  function getTypeInfo(workoutTypeId: number | undefined, legacyType: string): WorkoutTypeDefinition {
    if (workoutTypeId) {
      const dynamicType = getTypeById(workoutTypeId)
      if (dynamicType) {
        return {
          id: dynamicType.id.toString() as any,
          name: dynamicType.name,
          icon: dynamicType.icon,
          color: dynamicType.color,
          category: dynamicType.category as any,
        }
      }
    }
    const legacyTypeFound = getTypeByLegacyId(legacyType)
    if (legacyTypeFound) {
      return {
        id: legacyTypeFound.id.toString() as any,
        name: legacyTypeFound.name,
        icon: legacyTypeFound.icon,
        color: legacyTypeFound.color,
        category: legacyTypeFound.category as any,
      }
    }
    return WORKOUT_TYPES.find(t => t.id === 'other')!
  }

  async function fetchWorkoutTypes() {
    try {
      isLoading.value = true
      error.value = null
      const types = await api.getWorkoutTypes()
      // console.log('[DEBUG] API returned workout types:', types)
      // console.log('[DEBUG] Types count:', types?.length)
      // if (types && types.length > 0) {
      //   console.log('[DEBUG] First type sample:', JSON.stringify(types[0]))
      //   console.log('[DEBUG] is_custom values:', types.map(t => ({ name: t.name, is_custom: t.is_custom, type: typeof t.is_custom })))
      // }
      workoutTypes.value = types
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取运动类型失败'
      console.error('Failed to fetch workout types:', e)
    } finally {
      isLoading.value = false
    }
  }

  async function createWorkoutType(data: CreateWorkoutTypeDto): Promise<WorkoutTypeItem | null> {
    try {
      isLoading.value = true
      error.value = null
      const newType = await api.createWorkoutType(data)
      workoutTypes.value = [...workoutTypes.value, newType]
      return newType
    } catch (e) {
      error.value = e instanceof Error ? e.message : '创建运动类型失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  async function updateWorkoutType(id: number, data: UpdateWorkoutTypeDto): Promise<WorkoutTypeItem | null> {
    try {
      isLoading.value = true
      error.value = null
      const updated = await api.updateWorkoutType(id, data)
      workoutTypes.value = workoutTypes.value.map(t => t.id === id ? updated : t)
      return updated
    } catch (e) {
      error.value = e instanceof Error ? e.message : '更新运动类型失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  async function deleteWorkoutType(id: number): Promise<boolean> {
    try {
      isLoading.value = true
      error.value = null
      await api.deleteWorkoutType(id)
      workoutTypes.value = workoutTypes.value.filter(t => t.id !== id)
      return true
    } catch (e) {
      error.value = e instanceof Error ? e.message : '删除运动类型失败'
      return false
    } finally {
      isLoading.value = false
    }
  }

  return {
    workoutTypes,
    defaultTypes,
    customTypes,
    allTypes,
    isLoading,
    error,
    fetchWorkoutTypes,
    getTypeById,
    getTypeByLegacyId,
    getTypeInfo,
    createWorkoutType,
    updateWorkoutType,
    deleteWorkoutType,
  }
})
