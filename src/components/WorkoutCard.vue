<script setup lang="ts">
import { ref, computed } from 'vue'
import type { Workout } from '@/services/types'
import { formatDate, formatDuration, getIntensityLabel, calculateCalories } from '@/utils/date'
import { useWorkoutsStore } from '@/stores/workouts'
import { useWorkoutTypesStore } from '@/stores/workoutTypes'

const props = defineProps<{
  workout: Workout
}>()

const emit = defineEmits<{
  edit: [workout: Workout]
}>()

const workoutsStore = useWorkoutsStore()
const workoutTypesStore = useWorkoutTypesStore()

const typeInfo = computed(() => {
  return workoutTypesStore.getTypeInfo(props.workout.workout_type_id, props.workout.type)
})

const estimatedCalories = computed(() => {
  if (props.workout.calories) return props.workout.calories
  return calculateCalories(
    props.workout.type,
    props.workout.duration,
    props.workout.intensity,
    props.workout.workout_type_id,
    typeInfo.value.category
  )
})

const showDetails = ref(false)

async function handleDelete() {
  if (confirm('确定要删除这条运动记录吗？')) {
    console.log('[WorkoutCard] Deleting workout:', props.workout.id)
    await workoutsStore.deleteWorkout(props.workout.id)
    console.log('[WorkoutCard] Delete complete, remaining workouts:', workoutsStore.workouts.length)
  }
}
</script>

<template>
  <div 
    class="bg-white rounded-xl shadow-sm border border-gray-100 p-4 hover:shadow-md transition-shadow cursor-pointer"
    @click="showDetails = !showDetails"
  >
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-3">
        <div 
          class="w-12 h-12 rounded-full flex items-center justify-center text-2xl"
          :style="{ backgroundColor: typeInfo.color + '20' }"
        >
          {{ typeInfo.icon }}
        </div>
        <div>
          <h3 class="font-semibold text-gray-800">{{ typeInfo.name }}</h3>
          <p class="text-sm text-gray-500">{{ formatDate(workout.date, 'long') }}</p>
        </div>
      </div>
      
      <div class="text-right">
        <div class="text-lg font-semibold text-gray-800">
          {{ formatDuration(workout.duration) }}
        </div>
        <div class="text-sm text-gray-500">
          强度 {{ workout.intensity }}/5
        </div>
      </div>
    </div>

    <div v-if="showDetails" class="mt-4 pt-4 border-t border-gray-100">
      <div class="grid grid-cols-2 gap-4 text-sm">
        <div>
          <span class="text-gray-500">消耗热量</span>
          <p class="font-medium">{{ estimatedCalories }} kcal</p>
        </div>
        <div>
          <span class="text-gray-500">强度感受</span>
          <p class="font-medium">{{ getIntensityLabel(workout.intensity) }}</p>
        </div>
      </div>
      
      <p v-if="workout.notes" class="mt-3 text-sm text-gray-600 bg-gray-50 rounded-lg p-3">
        {{ workout.notes }}
      </p>
      
      <div class="mt-4 flex gap-2">
        <button 
          @click.stop="emit('edit', workout)"
          class="flex-1 py-2 px-4 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium"
        >
          编辑
        </button>
        <button 
          @click.stop="handleDelete"
          class="flex-1 py-2 px-4 bg-red-50 text-red-500 rounded-lg hover:bg-red-100 transition-colors text-sm font-medium"
        >
          删除
        </button>
      </div>
    </div>
  </div>
</template>
