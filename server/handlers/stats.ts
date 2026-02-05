import type { Env } from './auth'
import type { WorkoutStats } from '../../src/services/types'

interface WorkoutRecord {
  id: number
  date: string
  type: string
  duration: number
  intensity: number
  calories: number | null
  created_at: string
}

function mapCalories(workout: WorkoutRecord): number {
  if (workout.calories) return workout.calories
  
  const METValues: Record<string, number> = {
    running: 9.8,
    cycling: 7.5,
    swimming: 8.0,
    walking: 3.8,
    hiit: 11.0,
    strength: 5.0,
    yoga: 3.0,
    other: 5.0,
  }
  
  const met = METValues[workout.type] || 5.0
  const weight = 70
  const intensityMultiplier = workout.intensity / 3
  return Math.round(met * weight * (workout.duration / 60) * intensityMultiplier)
}

function getWeekLabel(date: Date): string {
  const start = new Date(date)
  start.setDate(start.getDate() - start.getDay())
  return start.toISOString().split('T')[0]
}

async function ensureTableExists(env: Env): Promise<void> {
  try {
    await env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS workouts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        type TEXT NOT NULL,
        duration INTEGER NOT NULL,
        intensity INTEGER NOT NULL CHECK(intensity >= 1 AND intensity <= 5),
        calories INTEGER,
        notes TEXT,
        user_id TEXT NOT NULL DEFAULT 'single_user',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `).run()
  } catch (e) {
    console.error('Failed to create table:', e)
  }
}

export async function handleGetStats(request: Request, env: Env): Promise<Response> {
  await ensureTableExists(env)
  
  try {
    const body = await request.json() as { start?: string; end?: string }
    const { start, end } = body

    let query = 'SELECT * FROM workouts WHERE user_id = ?'
    const params: unknown[] = ['single_user']

    if (start) {
      query += ' AND date >= ?'
      params.push(start)
    }
    if (end) {
      query += ' AND date <= ?'
      params.push(end)
    }

    const result = await env.DB.prepare(query).bind(...params).all<WorkoutRecord>()
    const workouts = result.results || []

    const totalDuration = workouts.reduce((sum, w) => sum + w.duration, 0)
    const totalCalories = workouts.reduce((sum, w) => sum + mapCalories(w), 0)
    const averageIntensity = workouts.length > 0
      ? Math.round(workouts.reduce((sum, w) => sum + w.intensity, 0) / workouts.length * 10) / 10
      : 0

    const weeklyStats: { week: string; workouts: number; duration: number; calories: number }[] = []
    const monthlyStats: { month: string; workouts: number; duration: number; calories: number }[] = []
    const weekMap = new Map<string, { workouts: number; duration: number; calories: number }>()
    const monthMap = new Map<string, { workouts: number; duration: number; calories: number }>()

    workouts.forEach(w => {
      const week = getWeekLabel(new Date(w.date))
      const month = w.date.slice(0, 7)
      const calories = mapCalories(w)

      if (!weekMap.has(week)) {
        weekMap.set(week, { workouts: 0, duration: 0, calories: 0 })
      }
      const weekData = weekMap.get(week)!
      weekData.workouts++
      weekData.duration += w.duration
      weekData.calories += calories

      if (!monthMap.has(month)) {
        monthMap.set(month, { workouts: 0, duration: 0, calories: 0 })
      }
      const monthData = monthMap.get(month)!
      monthData.workouts++
      monthData.duration += w.duration
      monthData.calories += calories
    })

    weekMap.forEach((data, week) => {
      weeklyStats.push({ week, ...data })
    })

    monthlyStats.push(...Array.from(monthMap.entries()).map(([month, data]) => ({ month, ...data })))

    weeklyStats.sort((a, b) => a.week.localeCompare(b.week))
    monthlyStats.sort((a, b) => a.month.localeCompare(b.month))

    const stats: WorkoutStats = {
      totalWorkouts: workouts.length,
      totalDuration,
      totalCalories,
      averageIntensity,
      weeklyStats,
      monthlyStats,
    }

    return Response.json(stats)
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to fetch stats' }, { status: 500 })
  }
}
