<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { Workout, WorkoutType } from '@/services/types'
import { WORKOUT_TYPES } from '@/services/types'
import { useWorkoutsStore } from '@/stores/workouts'
import WorkoutCard from './WorkoutCard.vue'

const workoutsStore = useWorkoutsStore()

const emit = defineEmits<{
  'add-new': []
  'edit': [workout: Workout]
}>()

const selectedType = ref<WorkoutType | ''>('')
const dateRange = ref<'week' | 'month' | 'all'>('month')

const filteredWorkouts = computed(() => {
  const list = workoutsStore.workouts
  
  let filtered = [...list]
  
  if (selectedType.value) {
    filtered = filtered.filter(w => w.type === selectedType.value)
  }
  
  if (dateRange.value !== 'all') {
    const now = new Date()
    const cutoff = new Date()
    
    if (dateRange.value === 'week') {
      cutoff.setDate(now.getDate() - 7)
    } else {
      cutoff.setMonth(now.getMonth() - 1)
    }
    
    filtered = filtered.filter(w => new Date(w.date) >= cutoff)
  }
  
  return filtered
})

const hasWorkouts = computed(() => workoutsStore.workouts.length > 0)
const hasFilteredWorkouts = computed(() => filteredWorkouts.value.length > 0)
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <h2 class="text-xl font-bold text-gray-800">运动记录</h2>
      <button
        @click="emit('add-new')"
        class="px-4 py-2 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 transition-colors flex items-center gap-2"
      >
        <span>+</span>
        <span>添加记录</span>
      </button>
    </div>

    <div class="flex flex-wrap gap-3">
      <select
        v-model="selectedType"
        class="px-4 py-2 rounded-lg border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none bg-white"
      >
        <option value="">全部类型</option>
        <option v-for="type in WORKOUT_TYPES" :key="type.id" :value="type.id">
          {{ type.icon }} {{ type.name }}
        </option>
      </select>

      <div class="flex rounded-lg border border-gray-200 overflow-hidden">
        <button
          v-for="range in [{ key: 'week', label: '本周' }, { key: 'month', label: '本月' }, { key: 'all', label: '全部' }]"
          :key="range.key"
          @click="dateRange = range.key as 'week' | 'month' | 'all'"
          class="px-4 py-2 text-sm font-medium transition-colors"
          :class="dateRange === range.key 
            ? 'bg-blue-500 text-white' 
            : 'bg-white text-gray-600 hover:bg-gray-50'"
        >
          {{ range.label }}
        </button>
      </div>
    </div>

    <div v-if="workoutsStore.isLoading" class="flex justify-center py-12">
      <div class="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full"></div>
    </div>

    <div v-else-if="!hasWorkouts" class="text-center py-12 bg-gray-50 rounded-xl">
      <div class="text-4xl mb-3">🏃</div>
      <p class="text-gray-500 mb-4">还没有运动记录</p>
      <button
        @click="emit('add-new')"
        class="px-6 py-2 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 transition-colors"
      >
        添加第一条记录
      </button>
    </div>

    <div v-else-if="!hasFilteredWorkouts" class="text-center py-12 bg-gray-50 rounded-xl">
      <p class="text-gray-500">没有符合条件的记录</p>
    </div>

    <div v-else class="space-y-3">
      <WorkoutCard
        v-for="workout in filteredWorkouts"
        :key="workout.id"
        :workout="workout"
        @edit="emit('edit', $event)"
      />
    </div>
  </div>
</template>
