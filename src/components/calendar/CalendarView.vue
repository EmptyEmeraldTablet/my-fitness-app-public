<script setup lang="ts">
import { useCalendar, type CalendarDay } from '@/composables/useCalendar'
import { useUIStore } from '@/stores/ui'
import { useWorkoutTypesStore } from '@/stores/workoutTypes'
import type { Workout, PlannedWorkout } from '@/services/types'
import { WORKOUT_TYPES } from '@/services/types'

const emit = defineEmits<{
  (e: 'dateClick', date: string): void
}>()

const uiStore = useUIStore()
const workoutTypesStore = useWorkoutTypesStore()
const {
  currentYear,
  currentMonth,
  currentMonthName,
  calendarWeeks,
  prevMonth,
  nextMonth,
  goToToday,
} = useCalendar()

function handleDateClick(day: CalendarDay) {
  if (day.fullDate) {
    emit('dateClick', day.fullDate)
  }
}

function getWorkoutColor(workouts: Workout[]): string {
  if (workouts.length === 0) return 'bg-gray-100'
  const typeInfo = workoutTypesStore.getTypeInfo(workouts[0]?.workout_type_id, workouts[0]?.type || '')
  return typeInfo.color || '#6b7280'
}

function getPlannedColor(planned: PlannedWorkout): string {
  const typeInfo = workoutTypesStore.getTypeInfo(undefined, planned.workoutType)
  return typeInfo.color || '#6b7280'
}

function getComplianceBorderColor(type?: string): string {
  if (type === 'ontime') return '#FFD700'
  if (type === 'early') return '#22C55E'
  if (type === 'late') return '#F97316'
  return ''
}

const weekDays = ['日', '一', '二', '三', '四', '五', '六']
</script>

<template>
  <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
    <div class="flex items-center justify-between mb-4">
      <div class="flex items-center gap-2">
        <button
          @click="prevMonth()"
          class="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          ◀
        </button>
        <h2 class="text-lg font-bold text-gray-800 min-w-[120px] text-center">
          {{ currentMonthName }}
        </h2>
        <button
          @click="nextMonth()"
          class="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          ▶
        </button>
      </div>
      <button
        @click="goToToday()"
        class="px-3 py-1 text-sm bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
      >
        今天
      </button>
    </div>

    <div class="grid grid-cols-7 gap-1 mb-2">
      <div
        v-for="day in weekDays"
        :key="day"
        class="text-center text-xs text-gray-500 font-medium py-2"
      >
        {{ day }}
      </div>
    </div>

    <div class="grid grid-cols-7 gap-1">
      <template v-for="(week, weekIndex) in calendarWeeks" :key="weekIndex">
        <div
          v-for="day in week"
          :key="day.fullDate || `empty-${weekIndex}-${day.date}`"
          class="aspect-square flex flex-col items-center justify-start rounded-lg transition-all cursor-pointer relative"
          :class="[
            day.isCurrentMonth ? '' : 'opacity-30',
            day.isToday ? 'ring-2 ring-blue-500' : '',
            day.isWeekend && day.isCurrentMonth ? 'bg-gray-50' : 'bg-white',
            day.fullDate ? 'hover:ring-2 hover:ring-blue-300' : ''
          ]"
          :style="[
            day.isCurrentMonth && day.workouts.length > 0
              ? { backgroundColor: getWorkoutColor(day.workouts) + '15' }
              : {},
            day.complianceType ? { border: `2px solid ${getComplianceBorderColor(day.complianceType)}` } : {}
          ]"
          @click="handleDateClick(day)"
        >
          <span
            class="text-sm font-medium mt-0.5"
            :class="day.isToday ? 'text-blue-600' : 'text-gray-700'"
          >
            {{ day.date }}
          </span>

          <div class="flex items-center gap-0.5 mt-0.5">
            <span
              v-if="day.lunarDate && uiStore.showLunar && day.isCurrentMonth && day.date !== null"
              class="text-[9px] text-gray-400"
            >
              {{ day.lunarDate.dayCn }}
            </span>
          </div>

          <div
            v-if="day.isRestDay && day.isCurrentMonth"
            class="absolute bottom-0 left-0 right-0 flex items-center justify-center pb-0.5"
            title="休息日"
          >
            <span class="text-purple-500 text-[10px] font-medium">休</span>
          </div>

          <div
            v-else-if="day.plannedWorkouts && day.plannedWorkouts.length > 0 && day.isCurrentMonth"
            class="absolute bottom-0 left-0 right-0 flex items-center justify-center gap-0.5 pb-0.5"
          >
            <span
              v-for="(planned, idx) in day.plannedWorkouts.slice(0, 2)"
              :key="idx"
              class="w-2 h-2 rounded-full"
              :style="{ backgroundColor: getPlannedColor(planned) }"
              :title="planned.workoutType"
            ></span>
          </div>

          <div
            v-if="day.workouts.length > 0 && day.isCurrentMonth && !day.isRestDay"
            class="absolute bottom-0 left-0 right-0 flex items-center justify-center gap-0.5 pb-2"
          >
            <span
              v-for="(workout, idx) in day.workouts.slice(0, 3)"
              :key="idx"
              class="w-2 h-2 rounded-full"
              :style="{ backgroundColor: getWorkoutColor([workout]) }"
              :title="workout.type"
            ></span>
          </div>
        </div>
      </template>
    </div>

    <div class="flex items-center justify-center gap-4 mt-4 text-xs text-gray-500">
      <div class="flex items-center gap-1.5">
        <div class="w-2 h-2 rounded-full bg-gray-300"></div>
        <span>无</span>
      </div>
      <div class="flex items-center gap-1.5">
        <div class="w-2 h-2 rounded-full bg-red-400"></div>
        <span>运动</span>
      </div>
      <div class="flex items-center gap-1.5">
        <div class="w-2 h-2 rounded-full ring-1 ring-yellow-400"></div>
        <span>按时</span>
      </div>
      <div class="flex items-center gap-1.5">
        <div class="w-2 h-2 rounded-full ring-1 ring-green-400"></div>
        <span>提前</span>
      </div>
      <div class="flex items-center gap-1.5">
        <div class="w-2 h-2 rounded-full ring-1 ring-orange-400"></div>
        <span>延迟</span>
      </div>
    </div>
  </div>
</template>
