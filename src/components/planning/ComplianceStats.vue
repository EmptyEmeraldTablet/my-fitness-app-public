<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { usePlansStore } from '@/stores/plans'
import { useWorkoutTypesStore } from '@/stores/workoutTypes'
import { WORKOUT_TYPES } from '@/services/types'

const plansStore = usePlansStore()
const workoutTypesStore = useWorkoutTypesStore()

onMounted(() => {
  if (workoutTypesStore.workoutTypes.length === 0) {
    workoutTypesStore.fetchWorkoutTypes()
  }
})

const overallStats = computed(() => {
  const allRecords = plansStore.complianceRecords
  if (allRecords.length === 0) {
    return { total: 0, ontime: 0, early: 0, late: 0, rate: 0 }
  }

  const ontime = allRecords.filter(r => r.complianceType === 'ontime').length
  const early = allRecords.filter(r => r.complianceType === 'early').length
  const late = allRecords.filter(r => r.complianceType === 'late').length
  const rate = Math.round((ontime + early) / allRecords.length * 100)

  return { total: allRecords.length, ontime, early, late, rate }
})

function getWorkoutTypeInfo(type: string) {
  // 尝试将 type 转换为数字 ID
  const numericId = parseInt(type, 10)
  
  if (!isNaN(numericId)) {
    // 如果是数字 ID，使用 workoutTypesStore
    const dynamicType = workoutTypesStore.getTypeById(numericId)
    if (dynamicType) {
      return {
        id: dynamicType.id.toString() as any,
        name: dynamicType.name,
        icon: dynamicType.icon,
        color: dynamicType.color,
      }
    }
  }
  
  // 如果是旧式字符串 ID，使用 WORKOUT_TYPES 备用
  return WORKOUT_TYPES.find(t => t.id === type)
}

function getPlanStats(planId: number) {
  return plansStore.getPlanComplianceStats(planId)
}
</script>

<template>
  <div class="mt-6">
    <h3 class="text-lg font-bold text-gray-800 mb-4">履约统计</h3>

    <div v-if="overallStats.total > 0" class="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
      <div class="flex items-center justify-between mb-4">
        <span class="text-gray-600">总履约次数</span>
        <span class="text-2xl font-bold text-gray-800">{{ overallStats.total }}</span>
      </div>

      <div class="grid grid-cols-3 gap-3 mb-4">
        <div class="text-center p-3 rounded-lg bg-yellow-50">
          <div class="text-xl font-bold text-yellow-600">{{ overallStats.ontime }}</div>
          <div class="text-xs text-yellow-700">按时</div>
        </div>
        <div class="text-center p-3 rounded-lg bg-green-50">
          <div class="text-xl font-bold text-green-600">{{ overallStats.early }}</div>
          <div class="text-xs text-green-700">提前</div>
        </div>
        <div class="text-center p-3 rounded-lg bg-orange-50">
          <div class="text-xl font-bold text-orange-600">{{ overallStats.late }}</div>
          <div class="text-xs text-orange-700">延迟</div>
        </div>
      </div>

      <div class="flex items-center justify-between p-3 rounded-lg bg-blue-50">
        <span class="text-blue-700 font-medium">履约率</span>
        <span class="text-2xl font-bold text-blue-600">{{ overallStats.rate }}%</span>
      </div>
    </div>

    <div v-else class="bg-white rounded-xl p-6 shadow-sm border border-gray-100 text-center">
      <div class="text-4xl mb-2">📊</div>
      <div class="text-gray-500">暂无履约数据</div>
      <div class="text-sm text-gray-400 mt-1">添加运动记录后会自动统计</div>
    </div>

    <div v-if="plansStore.plans.length > 0" class="mt-4 space-y-3">
      <div
        v-for="plan in plansStore.plans"
        :key="plan.id"
        class="bg-white rounded-xl p-4 shadow-sm border border-gray-100"
      >
        <div class="flex items-center gap-3 mb-3">
          <span class="text-xl">{{ getWorkoutTypeInfo(plan.workoutType)?.icon }}</span>
          <span class="font-medium">{{ getWorkoutTypeInfo(plan.workoutType)?.name }}</span>
          <span
            class="px-2 py-0.5 text-xs rounded-full"
            :class="plan.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'"
          >
            {{ plan.isActive ? '启用' : '暂停' }}
          </span>
        </div>

        <div class="text-sm text-gray-500 mb-2">
          间隔 {{ plan.intervalDays }} 天
        </div>

        <div v-if="getPlanStats(plan.id).total > 0" class="space-y-2">
          <div class="flex items-center justify-between text-sm">
            <span class="text-gray-500">履约率</span>
            <span class="font-medium">{{ getPlanStats(plan.id).rate }}%</span>
          </div>
          <div class="flex items-center gap-2">
            <div class="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden flex">
              <div
                class="h-full bg-yellow-400"
                :style="{ width: `${(getPlanStats(plan.id).ontime / getPlanStats(plan.id).total) * 100}%` }"
              ></div>
              <div
                class="h-full bg-green-400"
                :style="{ width: `${(getPlanStats(plan.id).early / getPlanStats(plan.id).total) * 100}%` }"
              ></div>
              <div
                class="h-full bg-orange-400"
                :style="{ width: `${(getPlanStats(plan.id).late / getPlanStats(plan.id).total) * 100}%` }"
              ></div>
            </div>
          </div>
          <div class="flex items-center justify-between text-xs text-gray-400">
            <span>按时 {{ getPlanStats(plan.id).ontime }}</span>
            <span>提前 {{ getPlanStats(plan.id).early }}</span>
            <span>延迟 {{ getPlanStats(plan.id).late }}</span>
          </div>
        </div>

        <div v-else class="text-sm text-gray-400 text-center py-2">
          暂无履约记录
        </div>
      </div>
    </div>
  </div>
</template>
