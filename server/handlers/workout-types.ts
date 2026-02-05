import type { Env } from './auth'

interface WorkoutTypeRecord {
  id: number
  name: string
  icon: string
  color: string
  category: string
  is_custom: number
  sort_order: number
  created_at: string
  updated_at: string
}

const DEFAULT_WORKOUT_TYPES: Omit<WorkoutTypeRecord, 'id' | 'created_at' | 'updated_at'>[] = [
  { name: '跑步', icon: '🏃', color: '#ef4444', category: 'cardio', is_custom: 0, sort_order: 1 },
  { name: '骑行', icon: '🚴', color: '#3b82f6', category: 'cardio', is_custom: 0, sort_order: 2 },
  { name: '游泳', icon: '🏊', color: '#06b6d4', category: 'cardio', is_custom: 0, sort_order: 3 },
  { name: '步行', icon: '🚶', color: '#22c55e', category: 'cardio', is_custom: 0, sort_order: 4 },
  { name: 'HIIT', icon: '💥', color: '#f97316', category: 'cardio', is_custom: 0, sort_order: 5 },
  { name: '力量训练', icon: '🏋️', color: '#8b5cf6', category: 'strength', is_custom: 0, sort_order: 6 },
  { name: '瑜伽', icon: '🧘', color: '#ec4899', category: 'flexibility', is_custom: 0, sort_order: 7 },
  { name: '其他', icon: '⚡', color: '#6b7280', category: 'sports', is_custom: 0, sort_order: 8 },
]

function mapToWorkoutType(record: WorkoutTypeRecord) {
  return {
    id: record.id,
    name: record.name,
    icon: record.icon,
    color: record.color,
    category: record.category,
    is_custom: record.is_custom,
    sort_order: record.sort_order,
    user_id: 'single_user',
    created_at: record.created_at,
    updated_at: record.updated_at,
  }
}

async function ensureTableExists(env: Env): Promise<void> {
  try {
    await env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS workout_types (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        icon TEXT NOT NULL DEFAULT '⚡',
        color TEXT NOT NULL DEFAULT '#6b7280',
        category TEXT NOT NULL DEFAULT 'sports',
        is_custom INTEGER DEFAULT 0,
        sort_order INTEGER DEFAULT 0,
        user_id TEXT NOT NULL DEFAULT 'single_user',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `).run()
  } catch (e) {
    console.error('Failed to create workout_types table:', e)
  }
}

async function ensureDefaultTypes(env: Env): Promise<void> {
  try {
    const result = await env.DB.prepare(
      'SELECT COUNT(*) as count FROM workout_types WHERE user_id = ? AND is_custom = 0'
    ).bind('single_user').first<{ count: number }>()

    if (result && result.count === 0) {
      const stmt = await env.DB.prepare(`
        INSERT INTO workout_types (name, icon, color, category, is_custom, sort_order, user_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)

      for (const type of DEFAULT_WORKOUT_TYPES) {
        await stmt.bind(
          type.name,
          type.icon,
          type.color,
          type.category,
          type.is_custom,
          type.sort_order,
          'single_user'
        ).run()
      }
    }
  } catch (e) {
    console.error('Failed to ensure default types:', e)
  }
}

export async function handleGetWorkoutTypes(request: Request, env: Env): Promise<Response> {
  await ensureTableExists(env)
  await ensureDefaultTypes(env)

  try {
    const result = await env.DB.prepare(
      'SELECT * FROM workout_types WHERE user_id = ? ORDER BY sort_order ASC, id ASC'
    ).bind('single_user').all<WorkoutTypeRecord>()

    const types = (result.results || []).map(mapToWorkoutType)
    return Response.json(types)
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to fetch workout types' }, { status: 500 })
  }
}

export async function handleCreateWorkoutType(request: Request, env: Env): Promise<Response> {
  await ensureTableExists(env)

  try {
    const body = await request.json() as {
      name: string
      icon?: string
      color?: string
      category?: string
      sortOrder?: number
    }

    if (!body.name) {
      return Response.json({ error: 'Name is required' }, { status: 400 })
    }

    const result = await env.DB.prepare(`
      INSERT INTO workout_types (name, icon, color, category, is_custom, sort_order, user_id)
      VALUES (?, ?, ?, ?, 1, ?, ?)
      RETURNING *
    `).bind(
      body.name,
      body.icon || '⚡',
      body.color || '#6b7280',
      body.category || 'sports',
      body.sortOrder || 999,
      'single_user'
    ).first<WorkoutTypeRecord>()

    if (!result) {
      return Response.json({ error: 'Failed to create workout type' }, { status: 500 })
    }

    return Response.json(mapToWorkoutType(result), { status: 201 })
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to create workout type' }, { status: 500 })
  }
}

export async function handleUpdateWorkoutType(request: Request, env: Env, id: number): Promise<Response> {
  try {
    const body = await request.json() as Partial<{
      name: string
      icon: string
      color: string
      category: string
      sortOrder: number
    }>

    const updates: string[] = []
    const params: (string | number | null)[] = []

    if (body.name !== undefined) {
      updates.push('name = ?')
      params.push(body.name)
    }
    if (body.icon !== undefined) {
      updates.push('icon = ?')
      params.push(body.icon)
    }
    if (body.color !== undefined) {
      updates.push('color = ?')
      params.push(body.color)
    }
    if (body.category !== undefined) {
      updates.push('category = ?')
      params.push(body.category)
    }
    if (body.sortOrder !== undefined) {
      updates.push('sort_order = ?')
      params.push(body.sortOrder)
    }

    if (updates.length === 0) {
      return Response.json({ error: 'No updates provided' }, { status: 400 })
    }

    updates.push('updated_at = datetime("now")')
    params.push(id)
    params.push('single_user')

    const result = await env.DB.prepare(`
      UPDATE workout_types SET ${updates.join(', ')} WHERE id = ? AND user_id = ? RETURNING *
    `).bind(...params).first<WorkoutTypeRecord>()

    if (!result) {
      return Response.json({ error: 'Workout type not found' }, { status: 404 })
    }

    return Response.json(mapToWorkoutType(result))
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to update workout type' }, { status: 500 })
  }
}

export async function handleDeleteWorkoutType(request: Request, env: Env, id: number): Promise<Response> {
  try {
    const result = await env.DB.prepare(
      'SELECT is_custom FROM workout_types WHERE id = ? AND user_id = ?'
    ).bind(id, 'single_user').first<{ is_custom: number }>()

    if (!result) {
      return Response.json({ error: 'Workout type not found' }, { status: 404 })
    }

    if (result.is_custom === 0) {
      return Response.json({ error: 'Cannot delete default workout type' }, { status: 400 })
    }

    const usageCheck = await env.DB.prepare(
      'SELECT COUNT(*) as count FROM workouts WHERE workout_type_id = ?'
    ).bind(id).first<{ count: number }>()

    if (usageCheck && usageCheck.count > 0) {
      return Response.json({
        error: 'Cannot delete workout type that is in use',
        count: usageCheck.count,
        message: `There are ${usageCheck.count} workout records using this type. Please reassign or delete those records first.`
      }, { status: 400 })
    }

    const deleteResult = await env.DB.prepare(
      'DELETE FROM workout_types WHERE id = ? AND user_id = ? RETURNING id'
    ).bind(id, 'single_user').first<{ id: number }>()

    if (!deleteResult) {
      return Response.json({ error: 'Failed to delete workout type' }, { status: 500 })
    }

    return new Response(null, { status: 204 })
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to delete workout type' }, { status: 500 })
  }
}
