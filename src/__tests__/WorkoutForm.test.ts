import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import WorkoutForm from '@/components/WorkoutForm.vue'

describe('WorkoutForm', () => {
  it('renders form elements', () => {
    const wrapper = mount(WorkoutForm, {
      props: { workout: null },
    })

    expect(wrapper.find('input[type="date"]').exists()).toBe(true)
    expect(wrapper.find('input[type="number"]').exists()).toBe(true)
    expect(wrapper.find('textarea').exists()).toBe(true)
  })

  it('shows add record button by default', () => {
    const wrapper = mount(WorkoutForm, {
      props: { workout: null },
    })

    const button = wrapper.find('button[type="submit"]')
    expect(button.text()).toContain('添加')
  })

  it('shows update button when editing', () => {
    const wrapper = mount(WorkoutForm, {
      props: {
        workout: {
          id: 1,
          date: '2026-02-04',
          type: 'running',
          duration: 30,
          intensity: 3,
          notes: 'test',
        },
      },
    })

    const button = wrapper.find('button[type="submit"]')
    expect(button.text()).toContain('更新')
  })

  it('calculates estimated calories', () => {
    const wrapper = mount(WorkoutForm, {
      props: { workout: null },
    })

    expect(wrapper.text()).toContain('预计')
  })

  it('has workout type buttons', () => {
    const wrapper = mount(WorkoutForm, {
      props: { workout: null },
    })

    expect(wrapper.text()).toContain('跑步')
    expect(wrapper.text()).toContain('骑行')
  })

  it('has number buttons for intensity', () => {
    const wrapper = mount(WorkoutForm, {
      props: { workout: null },
    })

    expect(wrapper.text()).toContain('1')
    expect(wrapper.text()).toContain('2')
    expect(wrapper.text()).toContain('3')
    expect(wrapper.text()).toContain('4')
    expect(wrapper.text()).toContain('5')
  })

  it('disables submit button when loading', () => {
    const wrapper = mount(WorkoutForm, {
      props: { workout: null, isLoading: true },
    })

    const button = wrapper.find('button[type="submit"]')
    expect(button.attributes('disabled')).toBeDefined()
  })
})
