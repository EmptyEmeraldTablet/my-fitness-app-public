import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useWorkoutsStore } from '@/stores/workouts'
import type { Workout } from '@/services/types'

const mockWorkouts: Workout[] = [
  {
    id: 1,
    date: '2026-02-04',
    type: 'running',
    duration: 30,
    intensity: 3,
    calories: 300,
    notes: '晨跑',
    createdAt: '2026-02-04 08:00:00',
    updatedAt: '2026-02-04 08:00:00',
  },
  {
    id: 2,
    date: '2026-02-03',
    type: 'cycling',
    duration: 45,
    intensity: 4,
    calories: 450,
    notes: '夜骑',
    createdAt: '2026-02-03 18:00:00',
    updatedAt: '2026-02-03 18:00:00',
  },
]

describe('workouts store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('initial state is empty', () => {
    const store = useWorkoutsStore()
    expect(store.workouts).toEqual([])
    expect(store.isLoading).toBe(false)
    expect(store.error).toBe(null)
  })

  it('sortedWorkouts returns workouts sorted by date descending', () => {
    const store = useWorkoutsStore()
    store.workouts = mockWorkouts

    const sorted = store.sortedWorkouts

    expect(sorted[0].id).toBe(1)
    expect(sorted[1].id).toBe(2)
  })

  it('getWorkoutTypeInfo returns correct type info for running', () => {
    const store = useWorkoutsStore()

    const runningInfo = store.getWorkoutTypeInfo('running')
    expect(runningInfo.name).toBe('跑步')
    expect(runningInfo.icon).toBe('🏃')
  })

  it('getWorkoutTypeInfo returns other for unknown type', () => {
    const store = useWorkoutsStore()

    const unknownInfo = store.getWorkoutTypeInfo('unknown')
    expect(unknownInfo.name).toBe('其他')
  })

  it('has workouts property', () => {
    const store = useWorkoutsStore()
    store.workouts = mockWorkouts

    expect(store.workouts).toHaveLength(2)
  })

  it('has isLoading property', () => {
    const store = useWorkoutsStore()
    expect(store.isLoading).toBe(false)
  })
})
