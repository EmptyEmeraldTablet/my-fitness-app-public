<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import type { Workout, CreateWorkoutDto, UpdateWorkoutDto } from '@/services/types'
import { WORKOUT_TYPES } from '@/services/types'
import { calculateCalories } from '@/utils/date'
import { useWorkoutTypesStore } from '@/stores/workoutTypes'

const props = defineProps<{
  workout?: Workout | null
  isLoading?: boolean
}>()

const emit = defineEmits<{
  submit: [data: CreateWorkoutDto | UpdateWorkoutDto]
  cancel: []
}>()

const workoutTypesStore = useWorkoutTypesStore()

onMounted(async () => {
  await workoutTypesStore.fetchWorkoutTypes()
})

const now = new Date()
const todayDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

const form = ref({
  id: undefined as number | undefined,
  date: todayDate,
  type: 'running' as string,
  workout_type_id: undefined as number | undefined,
  duration: 30,
  intensity: 3,
  calories: undefined as number | undefined,
  notes: '',
})

const availableTypes = computed(() => {
  if (workoutTypesStore.allTypes.length > 0) {
    return workoutTypesStore.allTypes.map(t => ({
      id: t.id,
      name: t.name,
      icon: t.icon,
      color: t.color,
    }))
  }
  return WORKOUT_TYPES
})

watch(() => props.workout, (workout) => {
  if (workout) {
    form.value = {
      id: workout.id,
      date: workout.date,
      type: workout.type,
      workout_type_id: workout.workout_type_id,
      duration: workout.duration,
      intensity: workout.intensity,
      calories: workout.calories,
      notes: workout.notes || '',
    }
  } else {
    // 新增模式：重置表单
    form.value = {
      id: undefined,
      date: todayDate,
      type: 'running',
      workout_type_id: undefined,
      duration: 30,
      intensity: 3,
      calories: undefined,
      notes: '',
    }
  }
}, { immediate: true })

const isEdit = computed(() => !!props.workout?.id)

const estimatedCalories = computed(() => {
  const selectedType = workoutTypesStore.getTypeById(form.value.workout_type_id || 0)
  return calculateCalories(
    form.value.type,
    form.value.duration,
    form.value.intensity,
    form.value.workout_type_id,
    selectedType?.category
  )
})

const intensityLabels = ['很轻松', '轻松', '中等', '较难', '极难']

function handleSubmit() {
  const submitData: any = { ...form.value }
  if (form.value.workout_type_id) {
    submitData.workout_type_id = form.value.workout_type_id
  }
  // 保留 id 用于编辑判断
  if (form.value.id) {
    submitData.id = form.value.id
  }
  emit('submit', submitData)
}

function selectType(typeId: number | string) {
  const numericId = typeof typeId === 'string' ? parseInt(typeId) : typeId
  const type = workoutTypesStore.getTypeById(numericId)
  form.value.workout_type_id = numericId
  form.value.type = type?.id.toString() || 'other'
}
</script>

<template>
  <form @submit.prevent="handleSubmit" class="space-y-4">
    <div>
      <label class="block text-sm font-medium text-gray-700 mb-2">运动类型</label>
      <div class="grid grid-cols-4 gap-2">
        <button
          v-for="type in availableTypes"
          :key="type.id"
          type="button"
          @click="selectType(type.id)"
          class="p-3 rounded-xl border-2 transition-all text-center"
          :class="form.workout_type_id === type.id || form.type === type.id.toString()
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-200 hover:border-gray-300'"
        >
          <div class="text-2xl mb-1">{{ type.icon }}</div>
          <div class="text-xs font-medium">{{ type.name }}</div>
        </button>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">日期</label>
        <input
          v-model="form.date"
          type="date"
          class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 outline-none"
        />
      </div>

      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">时长 (分钟)</label>
        <input
          v-model.number="form.duration"
          type="number"
          min="1"
          class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 outline-none"
        />
      </div>
    </div>

    <div>
      <label class="block text-sm font-medium text-gray-700 mb-2">
        强度 ({{ intensityLabels[form.intensity - 1] }})
      </label>
      <div class="flex gap-2">
        <button
          v-for="n in 5"
          :key="n"
          type="button"
          @click="form.intensity = n as 1 | 2 | 3 | 4 | 5"
          class="flex-1 py-2 rounded-lg border-2 transition-all font-medium text-sm"
          :class="form.intensity === n
            ? 'border-orange-400 bg-orange-50 text-orange-600'
            : 'border-gray-200 hover:border-gray-300 text-gray-600'"
        >
          {{ n }}
        </button>
      </div>
    </div>

    <div>
      <label class="block text-sm font-medium text-gray-700 mb-2">
        消耗热量 (可选)
        <span class="text-gray-400 font-normal">预计: {{ estimatedCalories }} kcal</span>
      </label>
      <input
        v-model.number="form.calories"
        type="number"
        min="0"
        placeholder="留空则使用估算值"
        class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 outline-none"
      />
    </div>

    <div>
      <label class="block text-sm font-medium text-gray-700 mb-2">备注 (可选)</label>
      <textarea
        v-model="form.notes"
        rows="3"
        placeholder="添加一些备注..."
        class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 outline-none resize-none"
      ></textarea>
    </div>

    <div class="flex gap-3 pt-2">
      <button
        type="submit"
        :disabled="isLoading"
        class="flex-1 py-3 px-6 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 transition-colors disabled:opacity-50"
      >
        {{ isLoading ? '保存中...' : (isEdit ? '更新' : '添加') }}
      </button>
      <button
        type="button"
        @click="emit('cancel')"
        class="py-3 px-6 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
      >
        取消
      </button>
    </div>
  </form>
</template>
