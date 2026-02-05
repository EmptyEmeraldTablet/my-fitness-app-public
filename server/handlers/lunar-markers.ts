import type { Env } from './auth'

interface LunarMarkerRecord {
  id: number
  type: string
  lunar_month: number | null
  lunar_day: number
  label: string
  color: string
  icon: string | null
  is_active: number
  user_id: string
  created_at: string
}

interface LunarMarker {
  id: number
  type: 'monthly' | 'yearly' | 'once'
  lunarMonth?: number
  lunarDay: number
  label: string
  color: string
  icon?: string
  isActive: boolean
  createdAt: string
}

function mapToLunarMarker(record: LunarMarkerRecord): LunarMarker {
  return {
    id: record.id,
    type: record.type as LunarMarker['type'],
    lunarMonth: record.lunar_month || undefined,
    lunarDay: record.lunar_day,
    label: record.label,
    color: record.color,
    icon: record.icon || undefined,
    isActive: record.is_active === 1,
    createdAt: record.created_at,
  }
}

async function ensureTableExists(env: Env): Promise<void> {
  try {
    await env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS lunar_markers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL CHECK(type IN ('monthly', 'yearly', 'once')),
        lunar_month INTEGER,
        lunar_day INTEGER NOT NULL,
        label TEXT NOT NULL,
        color TEXT NOT NULL,
        icon TEXT,
        is_active INTEGER DEFAULT 1,
        user_id TEXT NOT NULL DEFAULT 'single_user',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `).run()
  } catch (e) {
    console.error('Failed to create lunar_markers table:', e)
  }
}

export async function handleGetLunarMarkers(request: Request, env: Env): Promise<Response> {
  await ensureTableExists(env)

  try {
    const result = await env.DB.prepare(
      'SELECT * FROM lunar_markers WHERE user_id = ? ORDER BY lunar_day ASC'
    ).bind('single_user').all<LunarMarkerRecord>()

    const markers = (result.results || []).map(mapToLunarMarker)
    return Response.json(markers)
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to fetch lunar markers' }, { status: 500 })
  }
}

export async function handleCreateLunarMarker(request: Request, env: Env): Promise<Response> {
  await ensureTableExists(env)

  try {
    const body = await request.json() as {
      type: 'monthly' | 'yearly' | 'once'
      lunarMonth?: number
      lunarDay: number
      label: string
      color: string
      icon?: string
      isActive?: boolean
    }

    if (!body.type || !body.lunarDay || !body.label || !body.color) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const result = await env.DB.prepare(`
      INSERT INTO lunar_markers (type, lunar_month, lunar_day, label, color, icon, is_active, user_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      RETURNING *
    `).bind(
      body.type,
      body.lunarMonth || null,
      body.lunarDay,
      body.label,
      body.color,
      body.icon || null,
      body.isActive !== false ? 1 : 0,
      'single_user'
    ).first<LunarMarkerRecord>()

    if (!result) {
      return Response.json({ error: 'Failed to create lunar marker' }, { status: 500 })
    }

    return Response.json(mapToLunarMarker(result), { status: 201 })
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to create lunar marker' }, { status: 500 })
  }
}

export async function handleUpdateLunarMarker(request: Request, env: Env, id: number): Promise<Response> {
  try {
    const body = await request.json() as Partial<{
      type: 'monthly' | 'yearly' | 'once'
      lunarMonth: number
      lunarDay: number
      label: string
      color: string
      icon: string
      isActive: boolean
    }>

    const updates: string[] = []
    const params: (string | number | null)[] = []

    if (body.type !== undefined) {
      updates.push('type = ?')
      params.push(body.type)
    }
    if (body.lunarMonth !== undefined) {
      updates.push('lunar_month = ?')
      params.push(body.lunarMonth)
    }
    if (body.lunarDay !== undefined) {
      updates.push('lunar_day = ?')
      params.push(body.lunarDay)
    }
    if (body.label !== undefined) {
      updates.push('label = ?')
      params.push(body.label)
    }
    if (body.color !== undefined) {
      updates.push('color = ?')
      params.push(body.color)
    }
    if (body.icon !== undefined) {
      updates.push('icon = ?')
      params.push(body.icon)
    }
    if (body.isActive !== undefined) {
      updates.push('is_active = ?')
      params.push(body.isActive ? 1 : 0)
    }

    if (updates.length === 0) {
      return Response.json({ error: 'No updates provided' }, { status: 400 })
    }

    params.push(id)

    const result = await env.DB.prepare(`
      UPDATE lunar_markers SET ${updates.join(', ')} WHERE id = ? AND user_id = ? RETURNING *
    `).bind(...params, 'single_user').first<LunarMarkerRecord>()

    if (!result) {
      return Response.json({ error: 'Lunar marker not found' }, { status: 404 })
    }

    return Response.json(mapToLunarMarker(result))
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to update lunar marker' }, { status: 500 })
  }
}

export async function handleDeleteLunarMarker(request: Request, env: Env, id: number): Promise<Response> {
  try {
    const result = await env.DB.prepare(
      'DELETE FROM lunar_markers WHERE id = ? AND user_id = ? RETURNING id'
    ).bind(id, 'single_user').first<{ id: number }>()

    if (!result) {
      return Response.json({ error: 'Lunar marker not found' }, { status: 404 })
    }

    return new Response(null, { status: 204 })
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to delete lunar marker' }, { status: 500 })
  }
}

export async function handleGetLunarMarkerDates(request: Request, env: Env): Promise<Response> {
  await ensureTableExists(env)

  const url = new URL(request.url)
  const start = url.searchParams.get('start')
  const end = url.searchParams.get('end')

  try {
    const markersResult = await env.DB.prepare(
      'SELECT * FROM lunar_markers WHERE is_active = 1 AND user_id = ?'
    ).bind('single_user').all<LunarMarkerRecord>()

    const markers = (markersResult.results || []).map(mapToLunarMarker)
    const dates: Array<{
      date: string
      marker: LunarMarker
    }> = []

    const startDate = start ? new Date(start) : new Date()
    const endDate = end ? new Date(end) : new Date(startDate.getTime() + 30 * 24 * 60 * 60 * 1000)

    const lunarModule = await import('lunar-javascript')
    const Solar = (lunarModule as any).Solar

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0]
      const solar = Solar.fromYmd(d.getFullYear(), d.getMonth() + 1, d.getDate())
      const lunarDate = solar.getLunar()

      for (const marker of markers) {
        if (matchesLunarMarker(lunarDate, marker)) {
          dates.push({ date: dateStr, marker })
        }
      }
    }

    return Response.json(dates)
  } catch (e) {
    console.error('DB error:', e)
    return Response.json({ error: 'Failed to fetch lunar marker dates' }, { status: 500 })
  }
}

function matchesLunarMarker(
  lunarDate: any,
  marker: LunarMarker
): boolean {
  const lunarDay = lunarDate.getDay()
  const lunarMonth = lunarDate.getMonth()

  if (marker.type === 'monthly') {
    return lunarDay === marker.lunarDay
  }

  if (marker.type === 'yearly') {
    return lunarDay === marker.lunarDay && lunarMonth === marker.lunarMonth
  }

  return false
}
