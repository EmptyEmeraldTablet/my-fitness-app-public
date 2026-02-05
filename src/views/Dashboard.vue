<script setup lang="ts">
import { computed } from 'vue'
import { onMounted } from 'vue'
import { useWorkoutsStore } from '@/stores/workouts'
import { usePlansStore } from '@/stores/plans'
import { useRestDaysStore } from '@/stores/restdays'
import { useLunarMarkersStore } from '@/stores/lunarMarkers'
import { useWorkoutTypesStore } from '@/stores/workoutTypes'
import { useUIStore } from '@/stores/ui'
import { useStats } from '@/composables/useStats'
import { useWorkoutActions } from '@/composables/useWorkoutActions'
import WorkoutList from '@/components/WorkoutList.vue'
import WorkoutFormModal from '@/components/WorkoutFormModal.vue'
import CalendarView from '@/components/calendar/CalendarView.vue'
import CalendarDayDetail from '@/components/calendar/CalendarDayDetail.vue'
import WorkoutPlanManager from '@/components/planning/WorkoutPlanManager.vue'
import ComplianceStats from '@/components/planning/ComplianceStats.vue'
import RestDayManager from '@/components/restday/RestDayManager.vue'
import LunarMarkerManager from '@/components/lunar/LunarMarkerManager.vue'
import WorkoutTypeManager from '@/components/workoutType/WorkoutTypeManager.vue'
import RestDayModal from '@/components/restday/RestDayModal.vue'
import LunarMarkerModal from '@/components/lunar/LunarMarkerModal.vue'
import PlanForm from '@/components/planning/PlanForm.vue'
import type { Workout, PlannedWorkout, CreateWorkoutDto, UpdateWorkoutDto } from '@/services/types'
import { formatDuration } from '@/utils/date'

const workoutsStore = useWorkoutsStore()
const plansStore = usePlansStore()
const restDaysStore = useRestDaysStore()
const lunarMarkersStore = useLunarMarkersStore()
const workoutTypesStore = useWorkoutTypesStore()
const uiStore = useUIStore()

const { stats, typeDistribution } = useStats()
const { addWorkout } = useWorkoutActions()

onMounted(async () => {
  await Promise.all([
    workoutsStore.fetchWorkouts(),
    plansStore.fetchPlans(),
    restDaysStore.fetchRestDays(),
    lunarMarkersStore.fetchMarkers(),
    workoutTypesStore.fetchWorkoutTypes(),
  ])
  await Promise.all([
    plansStore.fetchPlannedWorkouts(),
    plansStore.fetchComplianceRecords(),
  ])
})

async function handleFormSubmit(data: CreateWorkoutDto | UpdateWorkoutDto) {
  const existingId = (data as any).id
  if (existingId && workoutsStore.workouts.find(w => w.id === existingId)) {
    await workoutsStore.updateWorkout(existingId, data)
  } else {
    await addWorkout(data as CreateWorkoutDto)
  }
}

function handleDateClick(date: string) {
  uiStore.selectDate(date)
}

const selectedDayWorkouts = computed(() => {
  const dateStr = uiStore.selectedDate?.split('T')[0]
  if (!dateStr) return []
  return workoutsStore.workoutsByDate.get(dateStr) || []
})

const selectedDayPlans = computed(() => {
  if (!uiStore.selectedDate) return []
  const dateStr = uiStore.selectedDate.split('T')[0]
  return plansStore.plannedWorkouts.filter(p => {
    const planDate = (p.date || '').split('T')[0]
    return planDate === dateStr
  })
})

const selectedDayRestDay = computed(() => {
  const dateStr = uiStore.selectedDate?.split('T')[0]
  if (!dateStr) return false
  return restDaysStore.isRestDay(dateStr)
})

const selectedDayCompliance = computed(() => {
  if (!uiStore.selectedDate) return undefined
  const dateStr = uiStore.selectedDate.split('T')[0]
  if (!dateStr) return undefined
  const record = plansStore.complianceRecords.find(r => r.actualDate === dateStr)
  return record?.complianceType
})

function handleAddWorkoutFromDetail() {
  uiStore.openWorkoutForm()
}

function handleEditWorkoutFromDetail(workout: Workout) {
  uiStore.openWorkoutForm(workout)
}

function handleAddPlanFromDetail() {
  uiStore.openPlanForm()
}

function handleEditPlanFromDetail(plan: PlannedWorkout) {
  uiStore.openPlanForm(plan)
}
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <header class="bg-white shadow-sm sticky top-0 z-10">
      <div class="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <span class="text-2xl">💪</span>
          <h1 class="text-xl font-bold text-gray-800">健身追踪</h1>
        </div>
        <div class="flex items-center gap-3">
          <button
            @click="uiStore.openWorkoutTypeModal()"
            class="p-2 rounded-lg hover:bg-gray-100 transition-colors text-green-500"
            title="管理运动类型"
          >
            🏷️
          </button>
          <button
            @click="uiStore.openRestDayModal()"
            class="p-2 rounded-lg hover:bg-gray-100 transition-colors text-purple-500"
            title="设置休息日"
          >
            🛋️
          </button>
          <button
            @click="uiStore.openLunarMarkerModal()"
            class="p-2 rounded-lg hover:bg-gray-100 transition-colors text-amber-500"
            title="设置农历标记"
          >
            🌙
          </button>
          <button
            @click="uiStore.toggleLunar()"
            class="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            :class="uiStore.showLunar ? 'text-yellow-500' : 'text-gray-400'"
            title="显示农历"
          >
            🗓️
          </button>
          <button
            @click="uiStore.toggleStats()"
            class="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            :class="uiStore.showStats ? 'text-blue-500' : 'text-gray-400'"
          >
            📊
          </button>
        </div>
      </div>
    </header>

    <main class="max-w-4xl mx-auto px-4 py-4 space-y-4">
      <div v-if="uiStore.showStats" class="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div class="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div class="text-2xl mb-1">🏋️</div>
          <div class="text-2xl font-bold text-gray-800">{{ stats.workouts }}</div>
          <div class="text-sm text-gray-500">本月运动</div>
        </div>
        <div class="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div class="text-2xl mb-1">⏱️</div>
          <div class="text-2xl font-bold text-gray-800">{{ formatDuration(stats.duration) }}</div>
          <div class="text-sm text-gray-500">总时长</div>
        </div>
        <div class="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div class="text-2xl mb-1">🔥</div>
          <div class="text-2xl font-bold text-gray-800">{{ stats.calories }}</div>
          <div class="text-sm text-gray-500">消耗热量</div>
        </div>
        <div class="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div class="text-2xl mb-1">📅</div>
          <div class="text-2xl font-bold text-gray-800">{{ stats.activeDays }}</div>
          <div class="text-sm text-gray-500">活跃天数</div>
        </div>
      </div>

      <CalendarView
        @date-click="handleDateClick"
      />

      <div v-if="uiStore.showCalendarDetail && uiStore.selectedDate">
        <CalendarDayDetail
          :date="uiStore.selectedDate"
          :workouts="selectedDayWorkouts"
          :planned-workouts="selectedDayPlans"
          :is-rest-day="selectedDayRestDay"
          :compliance-type="selectedDayCompliance"
          @close="uiStore.closeCalendarDetail()"
          @add-workout="handleAddWorkoutFromDetail"
          @edit-workout="handleEditWorkoutFromDetail"
          @add-plan="handleAddPlanFromDetail"
          @edit-plan="handleEditPlanFromDetail"
          @delete-workout="workoutsStore.deleteWorkout"
        />
      </div>

      <WorkoutList
        @add-new="uiStore.openWorkoutForm()"
        @edit="handleEditWorkoutFromDetail"
      />

      <div v-if="uiStore.showStats" class="space-y-4">
        <WorkoutPlanManager />

        <ComplianceStats />

        <RestDayManager />

        <LunarMarkerManager />

        <WorkoutTypeManager />

        <div class="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div class="text-sm font-medium text-gray-500 mb-3">运动类型排行</div>
          <div class="space-y-2">
            <div
              v-for="(type, index) in typeDistribution"
              :key="type.id"
              class="flex items-center gap-3"
            >
              <div
                class="w-6 h-6 rounded-full flex items-center justify-center text-sm"
                :style="{ backgroundColor: type.color + '20' }"
              >
                {{ index + 1 }}
              </div>
              <span class="text-xl">{{ type.icon }}</span>
              <span class="flex-1 font-medium text-gray-800">{{ type.name }}</span>
              <span class="text-gray-500">{{ type.count }}次</span>
            </div>
          </div>
        </div>
      </div>
    </main>

    <RestDayModal
      v-if="uiStore.showRestDayModal"
      :is-open="uiStore.showRestDayModal"
      @close="uiStore.closeRestDayModal()"
    />

    <LunarMarkerModal
      v-if="uiStore.showLunarMarkerModal"
      :is-open="uiStore.showLunarMarkerModal"
      @close="uiStore.closeLunarMarkerModal()"
    />

    <WorkoutFormModal
      v-if="uiStore.showWorkoutForm"
      :is-open="uiStore.showWorkoutForm"
      :workout="uiStore.editingWorkout"
      :is-loading="workoutsStore.isLoading"
      @submit="handleFormSubmit"
      @cancel="uiStore.closeWorkoutForm()"
    />

    <PlanForm
      v-if="uiStore.showPlanForm"
      :is-open="uiStore.showPlanForm"
      :editing-plan="uiStore.editingPlan"
      :initial-date="uiStore.selectedDate || undefined"
      @close="uiStore.closePlanForm()"
    />
  </div>
</template>
