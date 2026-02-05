import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Workout, PlannedWorkout } from '@/services/types'

export const useUIStore = defineStore('ui', () => {
  const isLoading = ref(false)
  const globalError = ref<string | null>(null)

  const showWorkoutForm = ref(false)
  const editingWorkout = ref<Workout | null>(null)

  const showPlanForm = ref(false)
  const editingPlan = ref<PlannedWorkout | null>(null)

  const showPlanManager = ref(false)
  const showRestDayModal = ref(false)
  const showLunarMarkerModal = ref(false)
  const showWorkoutTypeModal = ref(false)

  const showCalendarDetail = ref(false)
  const selectedDate = ref<string | null>(null)

  const showLunar = ref(true)
  const showStats = ref(true)

  function setLoading(loading: boolean) {
    isLoading.value = loading
  }

  function setError(error: string | null) {
    globalError.value = error
  }

  function clearError() {
    globalError.value = null
  }

  function openWorkoutForm(workout?: Workout) {
    editingWorkout.value = workout || null
    showWorkoutForm.value = true
  }

  function closeWorkoutForm() {
    showWorkoutForm.value = false
    editingWorkout.value = null
  }

  function openPlanForm(plan?: PlannedWorkout) {
    editingPlan.value = plan || null
    showPlanForm.value = true
  }

  function closePlanForm() {
    showPlanForm.value = false
    editingPlan.value = null
  }

  function togglePlanManager() {
    showPlanManager.value = !showPlanManager.value
  }

  function openRestDayModal() {
    showRestDayModal.value = true
  }

  function closeRestDayModal() {
    showRestDayModal.value = false
  }

  function openLunarMarkerModal() {
    showLunarMarkerModal.value = true
  }

  function closeLunarMarkerModal() {
    showLunarMarkerModal.value = false
  }

  function openWorkoutTypeModal() {
    showWorkoutTypeModal.value = true
  }

  function closeWorkoutTypeModal() {
    showWorkoutTypeModal.value = false
  }

  function selectDate(date: string) {
    selectedDate.value = date
    showCalendarDetail.value = true
  }

  function closeCalendarDetail() {
    showCalendarDetail.value = false
    selectedDate.value = null
  }

  function toggleLunar() {
    showLunar.value = !showLunar.value
  }

  function toggleStats() {
    showStats.value = !showStats.value
  }

  return {
    isLoading,
    globalError,
    showWorkoutForm,
    editingWorkout,
    showPlanForm,
    editingPlan,
    showPlanManager,
    showRestDayModal,
    showLunarMarkerModal,
    showWorkoutTypeModal,
    showCalendarDetail,
    selectedDate,
    showLunar,
    showStats,
    setLoading,
    setError,
    clearError,
    openWorkoutForm,
    closeWorkoutForm,
    openPlanForm,
    closePlanForm,
    togglePlanManager,
    openRestDayModal,
    closeRestDayModal,
    openLunarMarkerModal,
    closeLunarMarkerModal,
    openWorkoutTypeModal,
    closeWorkoutTypeModal,
    selectDate,
    closeCalendarDetail,
    toggleLunar,
    toggleStats,
  }
})
