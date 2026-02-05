import type { Env } from './auth'
import type { WorkoutPlan } from '../../src/services/types'

interface WorkoutPlanRecord {
  id: number
  workout_type: string
  interval_days: number
  last_workout_date: string | null
  next_planned_date: string | null
  is_active: number
  user_id: string
  created_at: string
  updated_at: string
}

interface ComplianceRecord {
  id: number
  plan_id: number
  planned_date: string
  actual_date: string
  days_diff: number
  compliance_type: 'ontime' | 'early' | 'late'
  user_id: string
  created_at: string
}

function mapToWorkoutPlan(record: WorkoutPlanRecord): WorkoutPlan {
  return {
    id: record.id,
    workoutType: record.workout_type as any,
    intervalDays: record.interval_days,
    lastWorkoutDate: record.last_workout_date || undefined,
    nextPlannedDate: record.next_planned_date || undefined,
    isActive: record.is_active === 1,
    createdAt: record.created_at,
    updatedAt: record.updated_at,
  }
}

async function ensureTablesExist(env: Env): Promise<void> {
  try {
    await env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS workout_plans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        workout_type TEXT NOT NULL,
        interval_days INTEGER NOT NULL CHECK(interval_days > 0),
        last_workout_date TEXT,
        next_planned_date TEXT,
        is_active INTEGER DEFAULT 1,
        user_id TEXT NOT NULL DEFAULT 'single_user',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `).run()

    await env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS compliance_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        plan_id INTEGER NOT NULL,
        planned_date TEXT NOT NULL,
        actual_date TEXT NOT NULL,
        days_diff INTEGER NOT NULL,
        compliance_type TEXT NOT NULL CHECK(compliance_type IN ('ontime', 'early', 'late')),
        user_id TEXT NOT NULL DEFAULT 'single_user',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (plan_id) REFERENCES workout_plans(id) ON DELETE CASCADE
      )
    `).run()
  } catch (e) {
    console.error('Failed to create tables:', e)
  }
}

export async function handleGetPlans(request: Request, env: Env): Promise<Response> {
  await ensureTablesExist(env)

  try {
    const result = await env.DB.prepare(
      'SELECT * FROM workout_plans WHERE user_id = ? ORDER BY created_at DESC'
    ).bind('single_user').all<WorkoutPlanRecord>()

    const plans = (result.results || []).map(mapToWorkoutPlan)
    return Response.json(plans)
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to fetch plans' }, { status: 500 })
  }
}

export async function handleCreatePlan(request: Request, env: Env): Promise<Response> {
  await ensureTablesExist(env)

  try {
    const body = await request.json() as {
      workoutType: string
      intervalDays: number
      lastWorkoutDate?: string
      nextPlannedDate?: string
      isActive: boolean
    }

    const result = await env.DB.prepare(`
      INSERT INTO workout_plans (workout_type, interval_days, last_workout_date, next_planned_date, is_active, user_id)
      VALUES (?, ?, ?, ?, ?, ?)
      RETURNING *
    `).bind(
      body.workoutType,
      body.intervalDays,
      body.lastWorkoutDate || null,
      body.nextPlannedDate || null,
      body.isActive ? 1 : 0,
      'single_user'
    ).first<WorkoutPlanRecord>()

    if (!result) {
      return Response.json({ error: 'Failed to create plan' }, { status: 500 })
    }

    return Response.json(mapToWorkoutPlan(result), { status: 201 })
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to create plan' }, { status: 500 })
  }
}

export async function handleUpdatePlan(request: Request, env: Env, id: number): Promise<Response> {
  try {
    const body = await request.json() as Partial<{
      workoutType: string
      intervalDays: number
      lastWorkoutDate: string
      nextPlannedDate: string
      isActive: boolean
    }>

    const updates: string[] = []
    const params: (string | number | null)[] = []

    if (body.workoutType !== undefined) {
      updates.push('workout_type = ?')
      params.push(body.workoutType)
    }
    if (body.intervalDays !== undefined) {
      updates.push('interval_days = ?')
      params.push(body.intervalDays)
    }
    if (body.lastWorkoutDate !== undefined) {
      updates.push('last_workout_date = ?')
      params.push(body.lastWorkoutDate)
    }
    if (body.nextPlannedDate !== undefined) {
      updates.push('next_planned_date = ?')
      params.push(body.nextPlannedDate)
    }
    if (body.isActive !== undefined) {
      updates.push('is_active = ?')
      params.push(body.isActive ? 1 : 0)
    }

    if (updates.length === 0) {
      return Response.json({ error: 'No updates provided' }, { status: 400 })
    }

    updates.push('updated_at = datetime("now")')
    params.push(id)

    const result = await env.DB.prepare(`
      UPDATE workout_plans SET ${updates.join(', ')} WHERE id = ? AND user_id = ? RETURNING *
    `).bind(...params, 'single_user').first<WorkoutPlanRecord>()

    if (!result) {
      return Response.json({ error: 'Plan not found' }, { status: 404 })
    }

    return Response.json(mapToWorkoutPlan(result))
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to update plan' }, { status: 500 })
  }
}

export async function handleDeletePlan(request: Request, env: Env, id: number): Promise<Response> {
  try {
    const result = await env.DB.prepare(
      'DELETE FROM workout_plans WHERE id = ? AND user_id = ? RETURNING id'
    ).bind(id, 'single_user').first<{ id: number }>()

    if (!result) {
      return Response.json({ error: 'Plan not found' }, { status: 404 })
    }

    return new Response(null, { status: 204 })
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to delete plan' }, { status: 500 })
  }
}

interface RestDayRecord {
  id: number
  date: string
  reason: string
  category: string
  is_recurring: number
  recurring_pattern: string | null
}

function isRestDay(dateStr: string, restDays: RestDayRecord[]): boolean {
  const date = new Date(dateStr)
  return restDays.some(rest => {
    if (rest.date === dateStr) return true

    if (rest.is_recurring && rest.recurring_pattern) {
      try {
        const pattern = JSON.parse(rest.recurring_pattern)
        if (pattern.type === 'weekly') {
          return date.getDay() === pattern.value
        }
        if (pattern.type === 'monthly') {
          return date.getDate() === pattern.value
        }
      } catch (e) {
        // ignore
      }
    }
    return false
  })
}

function getNextNonRestDay(date: Date, restDays: RestDayRecord[]): Date {
  let nextDate = new Date(date)
  while (isRestDay(nextDate.toISOString().split('T')[0]!, restDays)) {
    nextDate.setDate(nextDate.getDate() + 1)
  }
  return nextDate
}

export async function handleGetPlannedWorkouts(request: Request, env: Env): Promise<Response> {
  await ensureTablesExist(env)

  const url = new URL(request.url)
  const start = url.searchParams.get('start')
  const end = url.searchParams.get('end')

  try {
    const plansResult = await env.DB.prepare(
      'SELECT * FROM workout_plans WHERE is_active = 1 AND user_id = ?'
    ).bind('single_user').all<WorkoutPlanRecord>()

    const restDaysResult = await env.DB.prepare(
      'SELECT * FROM rest_days WHERE user_id = ?'
    ).bind('single_user').all<RestDayRecord>()

    const plans = (plansResult.results || []).map(mapToWorkoutPlan)
    const restDays = restDaysResult.results || []
    const plannedWorkouts: Array<{
      date: string
      workoutType: string
      planId: number
      status: string
    }> = []

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const startDate = start ? new Date(start) : today
    const endDate = end ? new Date(end) : new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)

    plans.forEach(plan => {
      let nextDate: Date | null = null

      if (plan.nextPlannedDate) {
        nextDate = new Date(plan.nextPlannedDate)
      } else if (plan.lastWorkoutDate) {
        nextDate = new Date(plan.lastWorkoutDate)
        nextDate.setDate(nextDate.getDate() + plan.intervalDays)
      }

      if (!nextDate) {
        nextDate = new Date(today)
      }

      nextDate = getNextNonRestDay(nextDate, restDays)

      const maxIterations = 100
      let iterations = 0
      while (nextDate <= endDate && iterations < maxIterations) {
        iterations++
        const dateStr = nextDate.toISOString().split('T')[0]!

        if (nextDate >= startDate) {
          plannedWorkouts.push({
            date: dateStr,
            workoutType: plan.workoutType,
            planId: plan.id,
            status: 'pending'
          })
        }

        nextDate.setDate(nextDate.getDate() + plan.intervalDays)
        nextDate = getNextNonRestDay(nextDate, restDays)
      }
    })

    return Response.json(plannedWorkouts.sort((a, b) => a.date.localeCompare(b.date)))
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to fetch planned workouts' }, { status: 500 })
  }
}

export async function handleGetComplianceRecords(request: Request, env: Env): Promise<Response> {
  await ensureTablesExist(env)

  const url = new URL(request.url)
  const planId = url.searchParams.get('planId')

  try {
    let query = 'SELECT * FROM compliance_records WHERE user_id = ?'
    const params: (string | number)[] = ['single_user']

    if (planId) {
      query += ' AND plan_id = ?'
      params.push(parseInt(planId))
    }

    query += ' ORDER BY created_at DESC'

    const result = await env.DB.prepare(query).bind(...params).all<ComplianceRecord>()
    return Response.json(result.results || [])
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to fetch compliance records' }, { status: 500 })
  }
}

export async function handleCreateComplianceRecord(
  request: Request,
  env: Env
): Promise<Response> {
  await ensureTablesExist(env)

  try {
    const body = await request.json() as {
      planId: number
      plannedDate: string
      actualDate: string
      daysDiff: number
      complianceType: 'ontime' | 'early' | 'late'
    }

    const result = await env.DB.prepare(`
      INSERT INTO compliance_records (plan_id, planned_date, actual_date, days_diff, compliance_type, user_id)
      VALUES (?, ?, ?, ?, ?, ?)
      RETURNING *
    `).bind(
      body.planId,
      body.plannedDate,
      body.actualDate,
      body.daysDiff,
      body.complianceType,
      'single_user'
    ).first<ComplianceRecord>()

    if (!result) {
      return Response.json({ error: 'Failed to create compliance record' }, { status: 500 })
    }

    return Response.json(result, { status: 201 })
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to create compliance record' }, { status: 500 })
  }
}
