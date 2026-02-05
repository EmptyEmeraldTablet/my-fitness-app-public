import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import WorkoutList from '@/components/WorkoutList.vue'
import type { Workout } from '@/services/types'
import { createTestingPinia } from '@pinia/testing'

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
    notes: '',
    createdAt: '2026-02-03 18:00:00',
    updatedAt: '2026-02-03 18:00:00',
  },
]

describe('WorkoutList', () => {
  it('renders loading state', () => {
    const wrapper = mount(WorkoutList, {
      global: {
        plugins: [createTestingPinia({
          stubActions: false,
          initialState: {
            workouts: {
              workouts: [],
              isLoading: true,
            }
          }
        })],
      },
    })

    expect(wrapper.find('.animate-spin').exists()).toBe(true)
  })

  it('renders empty state when no workouts', () => {
    const wrapper = mount(WorkoutList, {
      global: {
        plugins: [createTestingPinia({
          stubActions: false,
          initialState: {
            workouts: {
              workouts: [],
              isLoading: false,
            }
          }
        })],
      },
    })

    expect(wrapper.text()).toContain('还没有运动记录')
  })

  it('renders workout cards when workouts exist', () => {
    const wrapper = mount(WorkoutList, {
      global: {
        plugins: [createTestingPinia({
          stubActions: false,
          initialState: {
            workouts: {
              workouts: mockWorkouts,
              isLoading: false,
            }
          }
        })],
      },
    })

    expect(wrapper.text()).toContain('跑步')
    expect(wrapper.text()).toContain('骑行')
  })

  it('has filter select for types', () => {
    const wrapper = mount(WorkoutList, {
      global: {
        plugins: [createTestingPinia({
          stubActions: false,
          initialState: {
            workouts: {
              workouts: [],
              isLoading: false,
            }
          }
        })],
      },
    })

    expect(wrapper.find('select').exists()).toBe(true)
  })

  it('has date range filters', () => {
    const wrapper = mount(WorkoutList, {
      global: {
        plugins: [createTestingPinia({
          stubActions: false,
          initialState: {
            workouts: {
              workouts: [],
              isLoading: false,
            }
          }
        })],
      },
    })

    expect(wrapper.text()).toContain('本周')
    expect(wrapper.text()).toContain('本月')
  })

  it('has add new button', () => {
    const wrapper = mount(WorkoutList, {
      global: {
        plugins: [createTestingPinia({
          stubActions: false,
          initialState: {
            workouts: {
              workouts: [],
              isLoading: false,
            }
          }
        })],
      },
    })

    expect(wrapper.text()).toContain('添加记录')
  })
})
