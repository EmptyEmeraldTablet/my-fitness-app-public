import type { Workout, CreateWorkoutDto } from '@/services/types'
import { useWorkoutsStore } from '@/stores/workouts'
import { usePlansStore } from '@/stores/plans'
import { useUIStore } from '@/stores/ui'

export function useWorkoutActions() {
  const workoutsStore = useWorkoutsStore()
  const plansStore = usePlansStore()
  const uiStore = useUIStore()

  async function addWorkout(data: CreateWorkoutDto): Promise<boolean> {
    const workout = await workoutsStore.addWorkout(data)
    if (workout) {
      await handlePlanUpdate(workout)
      uiStore.closeWorkoutForm()
      return true
    }
    return false
  }

  async function handlePlanUpdate(workout: Workout) {
    const matchingPlan = plansStore.plans.find(
      p => p.workoutType === workout.type && p.isActive
    )

    if (matchingPlan && matchingPlan.nextPlannedDate) {
      const complianceType = plansStore.checkCompliance(
        matchingPlan.nextPlannedDate,
        workout.date
      )
      const daysDiff = Math.floor(
        (new Date(workout.date).getTime() - new Date(matchingPlan.nextPlannedDate).getTime()) /
          (1000 * 60 * 60 * 24)
      )

      await plansStore.createComplianceRecord({
        planId: matchingPlan.id,
        plannedDate: matchingPlan.nextPlannedDate,
        actualDate: workout.date,
        daysDiff,
        complianceType,
      })

      await plansStore.updatePlan(matchingPlan.id, {
        lastWorkoutDate: workout.date,
        nextPlannedDate: plansStore.calculateNextPlannedDate(
          workout.date,
          matchingPlan.intervalDays
        ),
      })

      await plansStore.fetchPlannedWorkouts()
    }
  }

  return {
    addWorkout,
    handlePlanUpdate,
  }
}
