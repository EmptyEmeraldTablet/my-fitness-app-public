import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { WorkoutPlan, CreatePlanDto, PlannedWorkout, ComplianceRecord, CreateComplianceDto } from '@/services/types'
import { api } from '@/services/api'

export const usePlansStore = defineStore('plans', () => {
  const plans = ref<WorkoutPlan[]>([])
  const plannedWorkouts = ref<PlannedWorkout[]>([])
  const complianceRecords = ref<ComplianceRecord[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  const activePlans = computed(() => plans.value.filter(p => p.isActive))

  function calculateNextPlannedDate(lastWorkoutDate: string, intervalDays: number): string {
    const last = new Date(lastWorkoutDate)
    last.setDate(last.getDate() + intervalDays)
    return last.toISOString().split('T')[0] as string
  }

  function checkCompliance(plannedDate: string, actualDate: string): 'ontime' | 'early' | 'late' {
    const diff = Math.floor(
      (new Date(actualDate).getTime() - new Date(plannedDate).getTime()) / (1000 * 60 * 60 * 24)
    )
    if (diff === 0) return 'ontime'
    if (diff < 0) return 'early'
    return 'late'
  }

  function getPlanComplianceStats(planId: number) {
    const records = complianceRecords.value.filter(r => r.planId === planId)
    if (records.length === 0) {
      return { total: 0, ontime: 0, early: 0, late: 0, rate: 0 }
    }
    const ontime = records.filter(r => r.complianceType === 'ontime').length
    const early = records.filter(r => r.complianceType === 'early').length
    const late = records.filter(r => r.complianceType === 'late').length
    return {
      total: records.length,
      ontime,
      early,
      late,
      rate: Math.round((ontime + early) / records.length * 100),
    }
  }

  async function fetchPlans() {
    try {
      isLoading.value = true
      error.value = null
      plans.value = await api.getPlans()
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取计划失败'
    } finally {
      isLoading.value = false
    }
  }

  async function createPlan(data: CreatePlanDto): Promise<WorkoutPlan | null> {
    try {
      isLoading.value = true
      error.value = null
      const newPlan = await api.createPlan({
        ...data,
        isActive: data.isActive ?? true,
      } as any)
      plans.value.push(newPlan)
      return newPlan
    } catch (e) {
      error.value = e instanceof Error ? e.message : '创建计划失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  async function updatePlan(id: number, data: Partial<WorkoutPlan>): Promise<WorkoutPlan | null> {
    try {
      isLoading.value = true
      error.value = null
      const updated = await api.updatePlan(id, data)
      const index = plans.value.findIndex(p => p.id === id)
      if (index !== -1) {
        plans.value[index] = updated
      }
      return updated
    } catch (e) {
      error.value = e instanceof Error ? e.message : '更新计划失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  async function deletePlan(id: number): Promise<boolean> {
    try {
      isLoading.value = true
      error.value = null
      await api.deletePlan(id)
      plans.value = plans.value.filter(p => p.id !== id)
      return true
    } catch (e) {
      error.value = e instanceof Error ? e.message : '删除计划失败'
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function fetchPlannedWorkouts(start?: string, end?: string) {
    try {
      isLoading.value = true
      error.value = null
      plannedWorkouts.value = await api.getPlannedWorkouts(start, end)
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取计划运动失败'
    } finally {
      isLoading.value = false
    }
  }

  async function fetchComplianceRecords(planId?: number) {
    try {
      isLoading.value = true
      error.value = null
      complianceRecords.value = await api.getComplianceRecords(planId)
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取履约记录失败'
    } finally {
      isLoading.value = false
    }
  }

  async function createComplianceRecord(data: CreateComplianceDto) {
    try {
      isLoading.value = true
      error.value = null
      const newRecord = await api.createComplianceRecord(data)
      complianceRecords.value.unshift(newRecord)
      return newRecord
    } catch (e) {
      error.value = e instanceof Error ? e.message : '创建履约记录失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  return {
    plans,
    plannedWorkouts,
    complianceRecords,
    isLoading,
    error,
    activePlans,
    calculateNextPlannedDate,
    checkCompliance,
    getPlanComplianceStats,
    fetchPlans,
    createPlan,
    updatePlan,
    deletePlan,
    fetchPlannedWorkouts,
    fetchComplianceRecords,
    createComplianceRecord,
  }
})
