import { describe, it, expect } from 'vitest'
import { WORKOUT_TYPES, type Workout, type WorkoutType } from '@/services/types'

describe('types', () => {
  describe('WORKOUT_TYPES', () => {
    it('contains all workout types', () => {
      expect(WORKOUT_TYPES).toHaveLength(8)
    })

    it('has unique IDs', () => {
      const ids = WORKOUT_TYPES.map(t => t.id)
      const uniqueIds = [...new Set(ids)]
      expect(uniqueIds).toHaveLength(ids.length)
    })

    it('each type has required properties', () => {
      WORKOUT_TYPES.forEach(type => {
        expect(type).toHaveProperty('id')
        expect(type).toHaveProperty('name')
        expect(type).toHaveProperty('icon')
        expect(type).toHaveProperty('color')
        expect(type).toHaveProperty('category')
        expect(typeof type.id).toBe('string')
        expect(typeof type.name).toBe('string')
        expect(typeof type.icon).toBe('string')
        expect(typeof type.color).toBe('string')
        expect(typeof type.category).toBe('string')
      })
    })

    it('includes cardio types', () => {
      const cardioTypes = WORKOUT_TYPES.filter(t => t.category === 'cardio')
      expect(cardioTypes.length).toBeGreaterThan(0)
    })

    it('includes strength type', () => {
      const strengthType = WORKOUT_TYPES.find(t => t.id === 'strength')
      expect(strengthType).toBeDefined()
      expect(strengthType?.category).toBe('strength')
    })

    it('includes flexibility type', () => {
      const yogaType = WORKOUT_TYPES.find(t => t.id === 'yoga')
      expect(yogaType).toBeDefined()
      expect(yogaType?.category).toBe('flexibility')
    })
  })

  describe('Workout interface', () => {
    it('has all required properties', () => {
      const workout: Workout = {
        id: 1,
        date: '2026-02-04',
        type: 'running' as WorkoutType,
        duration: 30,
        intensity: 3,
        calories: 300,
        notes: 'test',
        createdAt: '2026-02-04',
        updatedAt: '2026-02-04',
      }

      expect(workout.id).toBe(1)
      expect(workout.date).toBe('2026-02-04')
      expect(workout.type).toBe('running')
      expect(workout.duration).toBe(30)
      expect(workout.intensity).toBe(3)
      expect(workout.calories).toBe(300)
      expect(workout.notes).toBe('test')
    })

    it('allows optional properties', () => {
      const workout: Workout = {
        id: 1,
        date: '2026-02-04',
        type: 'running' as WorkoutType,
        duration: 30,
        intensity: 3,
        createdAt: '2026-02-04',
        updatedAt: '2026-02-04',
      }

      expect(workout.calories).toBeUndefined()
      expect(workout.notes).toBeUndefined()
    })

    it('intensity is between 1 and 5', () => {
      const validIntensities: (1 | 2 | 3 | 4 | 5)[] = [1, 2, 3, 4, 5]

      validIntensities.forEach(intensity => {
        const workout: Workout = {
          id: 1,
          date: '2026-02-04',
          type: 'running' as WorkoutType,
          duration: 30,
          intensity,
          createdAt: '2026-02-04',
          updatedAt: '2026-02-04',
        }
        expect(workout.intensity).toBe(intensity)
      })
    })
  })
})
