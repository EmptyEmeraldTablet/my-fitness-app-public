<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { usePlansStore } from '@/stores/plans'
import { useWorkoutsStore } from '@/stores/workouts'
import { useWorkoutTypesStore } from '@/stores/workoutTypes'
import { WORKOUT_TYPES, type WorkoutType, type WorkoutPlan } from '@/services/types'
import type { CreatePlanDto } from '@/services/types'

const plansStore = usePlansStore()
const workoutsStore = useWorkoutsStore()
const workoutTypesStore = useWorkoutTypesStore()

const showForm = ref(false)
const editingPlan = ref<WorkoutPlan | null>(null)

const form = ref<CreatePlanDto>({
  workoutType: 'running' as WorkoutType,
  intervalDays: 3,
  isActive: true,
})

onMounted(() => {
  plansStore.fetchPlans()
  if (workoutTypesStore.workoutTypes.length === 0) {
    workoutTypesStore.fetchWorkoutTypes()
  }
})

// 获取所有运动类型选项（包括自定义类型）
const workoutTypeOptions = computed(() => {
  const types = workoutTypesStore.allTypes.length > 0
    ? workoutTypesStore.allTypes
    : WORKOUT_TYPES
  return types.map(t => ({
    id: t.id.toString(),
    name: t.name,
    icon: t.icon,
    color: t.color,
  }))
})

// 获取默认的运动类型 ID
const defaultWorkoutType = computed(() => {
  const options = workoutTypeOptions.value
  return options.length > 0 ? options[0]!.id : '1'
})

function openCreateForm() {
  editingPlan.value = null
  form.value = {
    workoutType: defaultWorkoutType.value as WorkoutType,
    intervalDays: 3,
    isActive: true,
  }
  showForm.value = true
}

function openEditForm(plan: WorkoutPlan) {
  editingPlan.value = plan
  form.value = {
    workoutType: plan.workoutType,
    intervalDays: plan.intervalDays,
    isActive: plan.isActive,
  }
  showForm.value = true
}

async function handleSubmit() {
  if (editingPlan.value) {
    await plansStore.updatePlan(editingPlan.value.id, {
      workoutType: form.value.workoutType,
      intervalDays: form.value.intervalDays,
      isActive: form.value.isActive,
    })
  } else {
    // 查找最近一次该类型的运动记录
    const recentWorkout = workoutsStore.workouts
      .filter(w => w.type === form.value.workoutType || w.workout_type_id?.toString() === form.value.workoutType)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]
    
    let lastWorkoutDate: string | undefined
    let nextPlannedDate: string | undefined
    
    if (recentWorkout) {
      const dateStr = recentWorkout.date.split('T')[0] as string
      lastWorkoutDate = dateStr
      const next = new Date(dateStr)
      next.setDate(next.getDate() + form.value.intervalDays)
      nextPlannedDate = next.toISOString().split('T')[0] as string
    } else {
      const today = new Date()
      nextPlannedDate = today.toISOString().split('T')[0] as string
    }
    
    await plansStore.createPlan({
      workoutType: form.value.workoutType,
      intervalDays: form.value.intervalDays,
      lastWorkoutDate,
      nextPlannedDate,
      isActive: form.value.isActive,
    })
  }
  await plansStore.fetchPlannedWorkouts()
  showForm.value = false
  editingPlan.value = null
}

async function handleDelete(id: number) {
  if (confirm('确定要删除此计划吗？')) {
    await plansStore.deletePlan(id)
  }
}

function togglePlanStatus(plan: WorkoutPlan) {
  plansStore.updatePlan(plan.id, { isActive: !plan.isActive })
}

function getTypeInfo(type: WorkoutType) {
  // 尝试将 type 转换为数字 ID
  const numericId = typeof type === 'string' ? parseInt(type, 10) : type
  
  if (!isNaN(numericId)) {
    // 如果是数字 ID，使用 workoutTypesStore
    const dynamicType = workoutTypesStore.getTypeById(numericId)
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
  
  // 如果是旧式字符串 ID，使用 WORKOUT_TYPES 备用
  const found = WORKOUT_TYPES.find(t => t.id === type)
  return found || WORKOUT_TYPES[0]!
}

function getStats(plan: WorkoutPlan) {
  return plansStore.getPlanComplianceStats(plan.id)
}
</script>

<template>
  <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
    <div class="flex items-center justify-between mb-6">
      <h3 class="text-lg font-bold text-gray-800">运动计划</h3>
      <button
        @click="openCreateForm"
        class="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium"
      >
        + 添加计划
      </button>
    </div>

    <div v-if="plansStore.isLoading" class="text-center py-8 text-gray-500">
      加载中...
    </div>

    <div v-else-if="plansStore.plans.length === 0" class="text-center py-8">
      <div class="text-4xl mb-3">📋</div>
      <p class="text-gray-500 mb-4">还没有运动计划</p>
      <button
        @click="openCreateForm"
        class="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm"
      >
        创建第一个计划
      </button>
    </div>

    <div v-else class="space-y-4">
      <div
        v-for="plan in plansStore.plans"
        :key="plan.id"
        class="border border-gray-200 rounded-xl p-4 transition-all"
        :class="{ 'opacity-60': !plan.isActive }"
      >
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div
              class="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
              :style="{ backgroundColor: getTypeInfo(plan.workoutType).color + '20' }"
            >
              {{ getTypeInfo(plan.workoutType).icon }}
            </div>
            <div>
              <div class="flex items-center gap-2">
                <span class="font-bold text-gray-800">{{ getTypeInfo(plan.workoutType).name }}</span>
                <span
                  class="px-2 py-0.5 text-xs rounded-full"
                  :class="plan.isActive ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-500'"
                >
                  {{ plan.isActive ? '启用' : '已暂停' }}
                </span>
              </div>
              <div class="text-sm text-gray-500">
                每 {{ plan.intervalDays }} 天运动一次
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <button
              @click="togglePlanStatus(plan)"
              class="p-2 rounded-lg hover:bg-gray-100 transition-colors"
              :class="plan.isActive ? 'text-green-500' : 'text-gray-400'"
              :title="plan.isActive ? '暂停计划' : '启用计划'"
            >
              {{ plan.isActive ? '✅' : '⏸️' }}
            </button>
            <button
              @click="openEditForm(plan)"
              class="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-400"
              title="编辑"
            >
              ✏️
            </button>
            <button
              @click="handleDelete(plan.id)"
              class="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-400"
              title="删除"
            >
              🗑️
            </button>
          </div>
        </div>

        <div v-if="getStats(plan).total > 0" class="mt-4 pt-4 border-t border-gray-100">
          <div class="flex items-center gap-4 text-sm">
            <div class="flex items-center gap-1">
              <span>履约率:</span>
              <span class="font-bold" :class="getStats(plan).rate >= 80 ? 'text-green-500' : getStats(plan).rate >= 50 ? 'text-yellow-500' : 'text-red-500'">
                {{ getStats(plan).rate }}%
              </span>
            </div>
            <div class="flex items-center gap-3 text-gray-500">
              <span>✅ {{ getStats(plan).ontime }}</span>
              <span>🎯 {{ getStats(plan).early }}</span>
              <span>⚠️ {{ getStats(plan).late }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showForm" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50" @click.self="showForm = false">
      <div class="bg-white rounded-xl p-6 w-full max-w-md mx-4">
        <h3 class="text-lg font-bold text-gray-800 mb-4">
          {{ editingPlan ? '编辑计划' : '添加运动计划' }}
        </h3>

        <form @submit.prevent="handleSubmit" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">运动类型</label>
            <div class="grid grid-cols-4 gap-2">
              <button
                v-for="type in workoutTypeOptions"
                :key="type.id"
                type="button"
                @click="form.workoutType = type.id as WorkoutType"
                class="p-3 rounded-xl border-2 transition-all text-center"
                :class="form.workoutType === type.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'"
              >
                <div class="text-xl mb-1">{{ type.icon }}</div>
                <div class="text-xs">{{ type.name }}</div>
              </button>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">运动间隔</label>
            <div class="flex items-center gap-2">
              <input
                v-model.number="form.intervalDays"
                type="number"
                min="1"
                max="365"
                class="flex-1 px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
              />
              <span class="text-gray-500">天</span>
            </div>
          </div>

          <div class="flex items-center gap-3">
            <label class="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                v-model="form.isActive"
                class="w-5 h-5 rounded border-gray-300 text-blue-500 focus:ring-blue-200"
              />
              <span class="text-sm text-gray-700">启用此计划</span>
            </label>
          </div>

          <div class="flex gap-3 pt-2">
            <button
              type="submit"
              :disabled="plansStore.isLoading"
              class="flex-1 py-3 px-6 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 transition-colors disabled:opacity-50"
            >
              {{ plansStore.isLoading ? '保存中...' : '保存' }}
            </button>
            <button
              type="button"
              @click="showForm = false"
              class="py-3 px-6 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
            >
              取消
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
