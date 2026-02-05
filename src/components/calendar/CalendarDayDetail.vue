<script setup lang="ts">
import { computed } from 'vue'
import type { Workout, PlannedWorkout, RestDay } from '@/services/types'
import { useUIStore } from '@/stores/ui'
import { useRestDaysStore } from '@/stores/restdays'
import { useWorkoutsStore } from '@/stores/workouts'
import { formatDuration } from '@/utils/date'

const props = defineProps<{
  date: string
  workouts: Workout[]
  plannedWorkouts: PlannedWorkout[]
  isRestDay: boolean
  complianceType?: 'ontime' | 'early' | 'late'
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'addWorkout'): void
  (e: 'addPlan'): void
  (e: 'editWorkout', workout: Workout): void
  (e: 'editPlan', plan: PlannedWorkout): void
  (e: 'deleteWorkout', id: number): void
}>()

const uiStore = useUIStore()
const restDaysStore = useRestDaysStore()
const workoutsStore = useWorkoutsStore()

const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

const formattedDate = computed(() => {
  const date = new Date(props.date)
  const month = date.getMonth() + 1
  const day = date.getDate()
  const weekday = weekDays[date.getDay()]
  return `${month}月${day}日 ${weekday}`
})

const totalDuration = computed(() => {
  return props.workouts.reduce((sum, w) => sum + w.duration, 0)
})

const totalCalories = computed(() => {
  return props.workouts.reduce((sum, w) => sum + (w.calories || 0), 0)
})

const restDayDetails = computed((): RestDay | undefined => {
  const dateStr = (props.date || '').split('T')[0]
  if (!dateStr) return undefined
  return restDaysStore.getRestDayByDate(dateStr)
})

const workoutTypeLabels: Record<string, string> = {
  running: '跑步',
  cycling: '骑行',
  swimming: '游泳',
  walking: '步行',
  hiit: 'HIIT',
  strength: '力量训练',
  yoga: '瑜伽',
  other: '其他',
}

const workoutTypeEmojis: Record<string, string> = {
  running: '🏃',
  cycling: '🚴',
  swimming: '🏊',
  walking: '🚶',
  hiit: '💥',
  strength: '🏋️',
  yoga: '🧘',
  other: '⚡',
}

const categoryLabels: Record<string, { label: string; icon: string }> = {
  work: { label: '工作', icon: '💼' },
  personal: { label: '个人', icon: '🏠' },
  health: { label: '健康', icon: '🏥' },
  travel: { label: '出行', icon: '✈️' },
  other: { label: '其他', icon: '📌' },
}

const intensityLabels = ['', '轻松', '适中', '中等', '较高', '极高']

async function handleDeleteWorkout(id: number) {
  if (confirm('确定要删除这条运动记录吗？')) {
    emit('deleteWorkout', id)
  }
}

function getPatternLabel(pattern: any): string {
  if (!pattern) return ''
  if (pattern.type === 'weekly') {
    const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    return `每周${weekDays[pattern.value] || ''}`
  }
  if (pattern.type === 'monthly') {
    return `每月${pattern.value}日`
  }
  return ''
}
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 bg-black/50 z-50 flex items-end justify-center" @click.self="emit('close')">
      <div class="bg-white rounded-t-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden animate-slide-up">
        <div class="p-4 border-b border-gray-100">
          <div class="flex items-center justify-between">
            <h2 class="text-xl font-bold text-gray-800">{{ formattedDate }}</h2>
            <button
              @click="emit('close')"
              class="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500"
            >
              ✕
            </button>
          </div>

          <div v-if="isRestDay" class="mt-2 inline-flex items-center gap-1 px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm">
            🛋️ 休息日
          </div>

          <div class="flex items-center gap-4 mt-3 text-sm text-gray-500 flex-wrap">
            <span v-if="workouts.length > 0" class="flex items-center gap-1">
              ⚡ {{ workouts.length }} 次运动
            </span>
            <span v-if="totalDuration > 0" class="flex items-center gap-1">
              ⏱️ {{ formatDuration(totalDuration) }}
            </span>
            <span v-if="totalCalories > 0" class="flex items-center gap-1">
              🔥 {{ totalCalories }} kcal
            </span>
            <span v-if="complianceType" class="flex items-center gap-1">
              <span v-if="complianceType === 'ontime'" class="text-yellow-500">✓ 按时</span>
              <span v-if="complianceType === 'early'" class="text-green-500">✓ 提前</span>
              <span v-if="complianceType === 'late'" class="text-orange-500">⚠ 延迟</span>
            </span>
          </div>
        </div>

        <div class="overflow-y-auto max-h-[60vh] p-4 space-y-4">
          <div v-if="isRestDay && restDayDetails" class="bg-purple-50 rounded-xl p-4">
            <div class="flex items-start gap-3">
              <span class="text-2xl">🛋️</span>
              <div class="flex-1">
                <div class="font-medium text-purple-800">
                  {{ categoryLabels[restDayDetails.category]?.label || '休息' }}
                  {{ categoryLabels[restDayDetails.category]?.icon }}
                </div>
                <div class="text-sm text-purple-600 mt-1">{{ restDayDetails.reason }}</div>
                <div v-if="restDayDetails.isRecurring && restDayDetails.recurringPattern" 
                     class="text-xs text-purple-500 mt-1">
                  {{ getPatternLabel(restDayDetails.recurringPattern) }}
                </div>
              </div>
            </div>
          </div>

          <div v-if="workouts.length > 0" class="space-y-2">
            <div class="text-sm font-medium text-gray-500 mb-2">运动记录</div>
            <div
              v-for="workout in workouts"
              :key="workout.id"
              class="bg-gray-50 rounded-xl p-4 hover:bg-gray-100 transition-colors"
            >
              <div class="flex items-start justify-between">
                <div class="flex items-center gap-3 flex-1" @click="emit('editWorkout', workout)">
                  <span class="text-2xl">{{ workoutTypeEmojis[workout.type] || '⚡' }}</span>
                  <div>
                    <div class="font-medium text-gray-800">{{ workoutTypeLabels[workout.type] || workout.type }}</div>
                    <div class="text-sm text-gray-500">
                      {{ formatDuration(workout.duration) }} · 强度{{ intensityLabels[workout.intensity] }}
                    </div>
                  </div>
                </div>
                <div class="flex items-center gap-1">
                  <button 
                    @click="emit('editWorkout', workout)"
                    class="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded"
                    title="编辑"
                  >
                    ✏️
                  </button>
                  <button 
                    @click="handleDeleteWorkout(workout.id!)"
                    class="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded"
                    title="删除"
                  >
                    🗑️
                  </button>
                </div>
              </div>
              <div v-if="workout.calories" class="mt-2 text-sm text-orange-600">
                🔥 {{ workout.calories }} kcal
              </div>
              <div v-if="workout.notes" class="mt-2 text-sm text-gray-600 bg-white rounded-lg p-2">
                {{ workout.notes }}
              </div>
            </div>
          </div>

          <div v-if="plannedWorkouts.length > 0" class="space-y-2">
            <div class="text-sm font-medium text-gray-500 mb-2">计划安排</div>
            <div
              v-for="plan in plannedWorkouts"
              :key="plan.id"
              class="border border-dashed border-blue-300 bg-blue-50/50 rounded-xl p-4 hover:bg-blue-50 transition-colors"
            >
              <div class="flex items-start justify-between">
                <div class="flex items-center gap-3 flex-1" @click="emit('editPlan', plan)">
                  <span class="text-2xl">{{ workoutTypeEmojis[plan.workoutType] || '📋' }}</span>
                  <div>
                    <div class="font-medium text-blue-800">{{ workoutTypeLabels[plan.workoutType] || plan.workoutType }}</div>
                    <div class="text-sm text-blue-600">已计划</div>
                  </div>
                </div>
                <button 
                  @click="emit('editPlan', plan)"
                  class="p-1.5 text-blue-400 hover:text-blue-600 hover:bg-blue-100 rounded"
                  title="编辑计划"
                >
                  ✏️
                </button>
              </div>
            </div>
          </div>

          <div v-if="workouts.length === 0 && plannedWorkouts.length === 0 && !isRestDay" class="text-center py-8 text-gray-400">
            <span class="text-3xl">📋</span>
            <p class="mt-2">暂无记录</p>
            <p class="text-sm">添加运动或计划</p>
          </div>
        </div>

        <div class="p-4 border-t border-gray-100 bg-gray-50">
          <div class="flex gap-3">
            <button
              @click="emit('addWorkout')"
              class="flex-1 py-3 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 transition-colors flex items-center justify-center gap-2"
            >
              <span>➕</span>
              添加运动
            </button>
            <button
              @click="emit('addPlan')"
              class="flex-1 py-3 bg-green-500 text-white rounded-xl font-medium hover:bg-green-600 transition-colors flex items-center justify-center gap-2"
            >
              <span>📅</span>
              添加计划
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.animate-slide-up {
  animation: slideUp 0.3s ease-out;
}

@keyframes slideUp {
  from {
    transform: translateY(100%);
  }
  to {
    transform: translateY(0);
  }
}
</style>
