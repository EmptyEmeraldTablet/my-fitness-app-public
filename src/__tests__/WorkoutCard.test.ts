import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import WorkoutCard from '@/components/WorkoutCard.vue'
import type { Workout } from '@/services/types'
import { createTestingPinia } from '@pinia/testing'

const mockWorkout: Workout = {
  id: 1,
  date: '2026-02-04',
  type: 'running',
  duration: 30,
  intensity: 3,
  calories: 300,
  notes: '晨跑',
  createdAt: '2026-02-04 08:00:00',
  updatedAt: '2026-02-04 08:00:00',
}

describe('WorkoutCard', () => {
  it('renders workout type', () => {
    const wrapper = mount(WorkoutCard, {
      props: { workout: mockWorkout },
      global: {
        plugins: [createTestingPinia({
          stubActions: false,
          initialState: {
            workouts: {
              workouts: [mockWorkout],
              isLoading: false,
            }
          }
        })],
      },
    })

    expect(wrapper.text()).toContain('跑步')
  })

  it('renders duration', () => {
    const wrapper = mount(WorkoutCard, {
      props: { workout: mockWorkout },
      global: {
        plugins: [createTestingPinia({
          stubActions: false,
          initialState: {
            workouts: {
              workouts: [mockWorkout],
              isLoading: false,
            }
          }
        })],
      },
    })

    expect(wrapper.text()).toContain('30分钟')
  })

  it('renders intensity', () => {
    const wrapper = mount(WorkoutCard, {
      props: { workout: mockWorkout },
      global: {
        plugins: [createTestingPinia({
          stubActions: false,
          initialState: {
            workouts: {
              workouts: [mockWorkout],
              isLoading: false,
            }
          }
        })],
      },
    })

    expect(wrapper.text()).toContain('3')
  })

  it('shows notes when clicked', async () => {
    const wrapper = mount(WorkoutCard, {
      props: { workout: mockWorkout },
      global: {
        plugins: [createTestingPinia({
          stubActions: false,
          initialState: {
            workouts: {
              workouts: [mockWorkout],
              isLoading: false,
            }
          }
        })],
      },
    })

    await wrapper.trigger('click')
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('晨跑')
  })

  it('renders without notes when empty', () => {
    const workoutWithoutNotes = { ...mockWorkout, notes: undefined, calories: undefined }
    const wrapper = mount(WorkoutCard, {
      props: { workout: workoutWithoutNotes },
      global: {
        plugins: [createTestingPinia({
          stubActions: false,
          initialState: {
            workouts: {
              workouts: [workoutWithoutNotes],
              isLoading: false,
            }
          }
        })],
      },
    })

    expect(wrapper.text()).toContain('跑步')
  })

  it('displays workout type icon', () => {
    const wrapper = mount(WorkoutCard, {
      props: { workout: mockWorkout },
      global: {
        plugins: [createTestingPinia({
          stubActions: false,
          initialState: {
            workouts: {
              workouts: [mockWorkout],
              isLoading: false,
            }
          }
        })],
      },
    })

    const icon = wrapper.find('.rounded-full')
    expect(icon.exists()).toBe(true)
  })
})
