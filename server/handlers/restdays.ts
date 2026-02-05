import type { Env } from './auth'

interface RestDayRecord {
  id: number
  date: string
  reason: string
  category: string
  is_recurring: number
  recurring_type: string | null
  recurring_value: number | null
  user_id: string
  created_at: string
}

interface RestDay {
  id: number
  date: string
  reason: string
  category: 'work' | 'personal' | 'health' | 'travel' | 'other'
  isRecurring: boolean
  recurringPattern?: {
    type: 'weekly' | 'monthly'
    value: number
  }
  createdAt: string
}

function mapToRestDay(record: RestDayRecord): RestDay {
  return {
    id: record.id,
    date: record.date,
    reason: record.reason,
    category: record.category as RestDay['category'],
    isRecurring: record.is_recurring === 1,
    recurringPattern: record.recurring_type && record.recurring_value !== null
      ? {
          type: record.recurring_type as 'weekly' | 'monthly',
          value: record.recurring_value
        }
      : undefined,
    createdAt: record.created_at,
  }
}

async function ensureTableExists(env: Env): Promise<void> {
  try {
    await env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS rest_days (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        reason TEXT NOT NULL,
        category TEXT NOT NULL CHECK(category IN ('work', 'personal', 'health', 'travel', 'other')),
        is_recurring INTEGER DEFAULT 0,
        recurring_type TEXT,
        recurring_value INTEGER,
        user_id TEXT NOT NULL DEFAULT 'single_user',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `).run()
  } catch (e) {
    console.error('Failed to create rest_days table:', e)
  }
}

export async function handleGetRestDays(request: Request, env: Env): Promise<Response> {
  await ensureTableExists(env)

  const url = new URL(request.url)
  const start = url.searchParams.get('start')
  const end = url.searchParams.get('end')

  try {
    let query = 'SELECT * FROM rest_days WHERE user_id = ?'
    const params: (string | number)[] = ['single_user']

    if (start) {
      query += ' AND date >= ?'
      params.push(start)
    }
    if (end) {
      query += ' AND date <= ?'
      params.push(end)
    }

    query += ' ORDER BY date ASC'

    const result = await env.DB.prepare(query).bind(...params).all<RestDayRecord>()
    const restDays = (result.results || []).map(mapToRestDay)

    return Response.json(restDays)
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to fetch rest days' }, { status: 500 })
  }
}

export async function handleCreateRestDay(request: Request, env: Env): Promise<Response> {
  await ensureTableExists(env)

  try {
    const body = await request.json() as {
      date: string
      reason: string
      category: 'work' | 'personal' | 'health' | 'travel' | 'other'
      isRecurring?: boolean
      recurringPattern?: {
        type: 'weekly' | 'monthly'
        value: number
      }
    }

    if (!body.date || !body.reason || !body.category) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const result = await env.DB.prepare(`
      INSERT INTO rest_days (date, reason, category, is_recurring, recurring_type, recurring_value, user_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      RETURNING *
    `).bind(
      body.date,
      body.reason,
      body.category,
      body.isRecurring ? 1 : 0,
      body.recurringPattern?.type || null,
      body.recurringPattern?.value || null,
      'single_user'
    ).first<RestDayRecord>()

    if (!result) {
      return Response.json({ error: 'Failed to create rest day' }, { status: 500 })
    }

    return Response.json(mapToRestDay(result), { status: 201 })
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to create rest day' }, { status: 500 })
  }
}

export async function handleDeleteRestDay(request: Request, env: Env, id: number): Promise<Response> {
  try {
    const result = await env.DB.prepare(
      'DELETE FROM rest_days WHERE id = ? AND user_id = ? RETURNING id'
    ).bind(id, 'single_user').first<{ id: number }>()

    if (!result) {
      return Response.json({ error: 'Rest day not found' }, { status: 404 })
    }

    return new Response(null, { status: 204 })
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to delete rest day' }, { status: 500 })
  }
}

export async function handleCheckRestDay(request: Request, env: Env, date: string): Promise<Response> {
  await ensureTableExists(env)

  try {
    const result = await env.DB.prepare(
      'SELECT * FROM rest_days WHERE date = ? AND user_id = ?'
    ).bind(date, 'single_user').first<RestDayRecord>()

    if (result) {
      return Response.json({ isRestDay: true, restDay: mapToRestDay(result) })
    }

    return Response.json({ isRestDay: false })
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to check rest day' }, { status: 500 })
  }
}

export function isRestDay(date: string, restDays: RestDay[]): boolean {
  const d = new Date(date)

  return restDays.some(rest => {
    if (rest.date === date) return true

    if (rest.isRecurring && rest.recurringPattern) {
      if (rest.recurringPattern.type === 'weekly') {
        return d.getDay() === rest.recurringPattern.value
      }
      if (rest.recurringPattern.type === 'monthly') {
        return d.getDate() === rest.recurringPattern.value
      }
    }

    return false
  })
}
