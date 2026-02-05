import { describe, it, expect } from 'vitest'
import {
  formatDate,
  formatDuration,
  formatCalories,
  calculateCalories,
  getIntensityLabel,
  getIntensityColor,
  getWeekStart,
  getWeekEnd,
  getMonthStart,
  getMonthEnd,
} from '@/utils/date'

describe('date utilities', () => {
  describe('formatDate', () => {
    it('formats date in short format', () => {
      expect(formatDate('2026-02-04', 'short')).toBe('2月4日')
    })

    it('formats date in long format', () => {
      const result = formatDate('2026-02-04', 'long')
      expect(result).toContain('2026')
      expect(result).toContain('2月')
      expect(result).toContain('4日')
    })
  })

  describe('formatDuration', () => {
    it('formats minutes only', () => {
      expect(formatDuration(30)).toBe('30分钟')
      expect(formatDuration(45)).toBe('45分钟')
    })

    it('formats hours only', () => {
      expect(formatDuration(60)).toBe('1小时')
      expect(formatDuration(120)).toBe('2小时')
    })

    it('formats hours and minutes', () => {
      expect(formatDuration(90)).toBe('1小时30分钟')
      expect(formatDuration(75)).toBe('1小时15分钟')
    })
  })

  describe('formatCalories', () => {
    it('formats calories correctly', () => {
      expect(formatCalories(300)).toBe('300 kcal')
      expect(formatCalories(0)).toBe('0 kcal')
    })
  })

  describe('calculateCalories', () => {
    it('calculates calories for running', () => {
      const calories = calculateCalories('running', 30, 3)
      expect(calories).toBeGreaterThan(0)
      expect(calories).toBeLessThan(500)
    })

    it('calculates calories for different intensities', () => {
      const lowIntensity = calculateCalories('running', 30, 1)
      const highIntensity = calculateCalories('running', 30, 5)
      expect(highIntensity).toBeGreaterThan(lowIntensity)
    })

    it('returns fallback for unknown type', () => {
      const calories = calculateCalories('unknown_type', 30, 3)
      expect(calories).toBeGreaterThan(0)
    })
  })

  describe('getIntensityLabel', () => {
    it('returns correct labels', () => {
      expect(getIntensityLabel(1)).toBe('很轻松')
      expect(getIntensityLabel(2)).toBe('轻松')
      expect(getIntensityLabel(3)).toBe('中等')
      expect(getIntensityLabel(4)).toBe('较难')
      expect(getIntensityLabel(5)).toBe('极难')
    })
  })

  describe('getIntensityColor', () => {
    it('returns different colors for different intensities', () => {
      const colors = [1, 2, 3, 4, 5].map(i => getIntensityColor(i as 1 | 2 | 3 | 4 | 5))
      const uniqueColors = [...new Set(colors)]
      expect(uniqueColors.length).toBe(5)
    })
  })

  describe('date range helpers', () => {
    it('getWeekStart returns Monday', () => {
      const wednesday = new Date('2026-02-04')
      const weekStart = getWeekStart(wednesday)
      expect(weekStart.getDay()).toBe(1)
    })

    it('getWeekEnd returns Sunday', () => {
      const wednesday = new Date('2026-02-04')
      const weekEnd = getWeekEnd(wednesday)
      expect(weekEnd.getDay()).toBe(0)
    })

    it('getMonthStart returns first day of month', () => {
      const date = new Date('2026-02-15')
      const monthStart = getMonthStart(date)
      expect(monthStart.getDate()).toBe(1)
    })

    it('getMonthEnd returns last day of month', () => {
      const febDate = new Date('2026-02-15')
      const febEnd = getMonthEnd(febDate)
      expect(febEnd.getDate()).toBe(28)
    })
  })
})
