<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { usePlansStore } from '@/stores/plans'
import { useWorkoutTypesStore } from '@/stores/workoutTypes'
import type { PlannedWorkout } from '@/services/types'
import { WORKOUT_TYPES } from '@/services/types'

const props = defineProps<{
  isOpen: boolean
  editingPlan?: PlannedWorkout | null
  initialDate?: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const plansStore = usePlansStore()
const workoutTypesStore = useWorkoutTypesStore()

onMounted(() => {
  if (workoutTypesStore.workoutTypes.length === 0) {
    workoutTypesStore.fetchWorkoutTypes()
  }
})

const today = new Date().toISOString().split('T')[0]

const workoutTypeOptions = computed(() => {
  const types = workoutTypesStore.allTypes.length > 0
    ? workoutTypesStore.allTypes
    : WORKOUT_TYPES
  return types.map(t => ({
    value: t.id.toString(),
    label: `${t.icon} ${t.name}`,
  }))
})

// 获取默认的运动类型 ID（第一个可用类型）
const defaultWorkoutType = computed(() => {
  const options = workoutTypeOptions.value
  return options.length > 0 ? options[0]!.value : '1'
})

const form = ref({
  workoutType: defaultWorkoutType.value,
  intervalDays: 2,
  startDate: today as string,
})

const intervalOptions = [
  { value: 1, label: '每天' },
  { value: 2, label: '每2天' },
  { value: 3, label: '每3天' },
  { value: 4, label: '每4天' },
  { value: 5, label: '每5天' },
  { value: 6, label: '每6天' },
  { value: 7, label: '每周' },
  { value: 14, label: '每2周' },
]

watch(() => props.editingPlan, (plan) => {
  if (plan) {
    // 编辑模式：使用计划中的类型，确保转换为字符串
    const workoutTypeValue = String(plan.workoutType)
    
    form.value = {
      workoutType: workoutTypeValue,
      intervalDays: plan.intervalDays || 2,
      startDate: ((plan.date || '').split('T')[0] || today) as string,
    }
  } else {
    // 新建模式：使用第一个可用类型
    form.value = {
      workoutType: defaultWorkoutType.value,
      intervalDays: 2,
      startDate: (props.initialDate || today) as string,
    }
  }
}, { immediate: true })

const isEditing = computed(() => !!props.editingPlan)

const canSubmit = computed(() => {
  return form.value.workoutType && form.value.intervalDays > 0 && !!form.value.startDate
})

async function handleSubmit() {
  if (!canSubmit.value) return

  const data = {
    workoutType: form.value.workoutType as any, // 类型断言：数字字符串到 WorkoutType
    intervalDays: form.value.intervalDays,
    lastWorkoutDate: form.value.startDate,
    isActive: true,
  }

  if (isEditing.value && props.editingPlan?.id) {
    await plansStore.updatePlan(props.editingPlan.id, data)
  } else {
    await plansStore.createPlan(data)
  }

  emit('close')
  resetForm()
}

function resetForm() {
  form.value = {
    workoutType: defaultWorkoutType.value,
    intervalDays: 2,
    startDate: today as string,
  }
}

function handleClose() {
  resetForm()
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="isOpen"
        class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
        @click.self="handleClose"
      >
        <div class="bg-white rounded-xl p-6 w-full max-w-md mx-4">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-bold text-gray-800">
              {{ isEditing ? '编辑运动计划' : '添加运动计划' }}
            </h3>
            <button
              @click="handleClose"
              class="text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          </div>

          <form @submit.prevent="handleSubmit" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">
                运动类型
              </label>
              <div class="grid grid-cols-4 gap-2">
                <button
                  v-for="opt in workoutTypeOptions"
                  :key="opt.value"
                  type="button"
                  @click="form.workoutType = opt.value"
                  class="p-2 rounded-lg border-2 text-center text-sm transition-all"
                  :class="form.workoutType === opt.value
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'"
                >
                  {{ opt.label }}
                </button>
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">
                运动周期
              </label>
              <select
                v-model="form.intervalDays"
                class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 outline-none"
              >
                <option v-for="opt in intervalOptions" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </option>
              </select>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">
                开始日期
              </label>
              <input
                v-model="form.startDate"
                type="date"
                class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 outline-none"
              />
            </div>

            <div class="flex gap-3 pt-2">
              <button
                type="submit"
                :disabled="!canSubmit || plansStore.isLoading"
                class="flex-1 py-3 px-6 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 transition-colors disabled:opacity-50"
              >
                {{ plansStore.isLoading ? '保存中...' : (isEditing ? '更新' : '保存') }}
              </button>
              <button
                type="button"
                @click="handleClose"
                class="py-3 px-6 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
              >
                取消
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .bg-white,
.modal-leave-active .bg-white {
  transition: transform 0.2s ease;
}

.modal-enter-from .bg-white,
.modal-leave-to .bg-white {
  transform: scale(0.95);
}
</style>
