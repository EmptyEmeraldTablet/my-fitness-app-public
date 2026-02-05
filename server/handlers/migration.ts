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

interface WorkoutRecord {
  id: number
  date: string
  type: string
  duration: number
  intensity: number
  calories: number | null
  notes: string | null
  created_at: string
  updated_at: string
}

const TYPE_NAME_TO_ID: Record<string, string> = {
  'running': '跑步',
  'cycling': '骑行',
  'swimming': '游泳',
  'walking': '步行',
  'hiit': 'HIIT',
  'strength': '力量训练',
  'yoga': '瑜伽',
  'other': '其他',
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

export async function runMigration(env: Env): Promise<{ success: boolean; message: string }> {
  console.log('Starting migration...')

  try {
    console.log('Creating workout_types table...')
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

    console.log('Checking if default types exist...')
    const existingTypes = await env.DB.prepare(
      'SELECT COUNT(*) as count FROM workout_types WHERE user_id = ? AND is_custom = 0'
    ).bind('single_user').first<{ count: number }>()

    if (existingTypes && existingTypes.count === 0) {
      console.log('Inserting default workout types...')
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
      console.log('Default types inserted.')
    } else {
      console.log('Default types already exist, skipping insertion.')
    }

    console.log('Checking if workout_type_id column exists in workouts...')
    const tableInfo = await env.DB.prepare('PRAGMA table_info(workouts)').all()
    const columns = (tableInfo.results || []).map((r: any) => r.name)
    
    if (!columns.includes('workout_type_id')) {
      console.log('Adding workout_type_id column to workouts table...')
      await env.DB.prepare('ALTER TABLE workouts ADD COLUMN workout_type_id INTEGER').run()

      console.log('Creating index on workout_type_id...')
      await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_workouts_type_id ON workouts(workout_type_id)').run()
    }

    console.log('Migrating existing workout data...')
    const workouts = await env.DB.prepare(
      'SELECT * FROM workouts'
    ).all<WorkoutRecord>()

    const updateStmt = await env.DB.prepare(`
      UPDATE workouts SET workout_type_id = ?, updated_at = datetime('now') WHERE id = ?
    `)

    let migratedCount = 0
    for (const workout of (workouts.results || [])) {
      const typeName = TYPE_NAME_TO_ID[workout.type]
      if (typeName) {
        const typeResult = await env.DB.prepare(
          'SELECT id FROM workout_types WHERE name = ? AND user_id = ?'
        ).bind(typeName, 'single_user').first<{ id: number }>()

        if (typeResult) {
          await updateStmt.bind(typeResult.id, workout.id).run()
          migratedCount++
        }
      }
    }
    console.log(`Migrated ${migratedCount} workouts.`)

    console.log('Verifying migration...')
    const verifyResult = await env.DB.prepare(
      'SELECT COUNT(*) as count FROM workouts WHERE workout_type_id IS NOT NULL'
    ).first<{ count: number }>()

    console.log(`Migration complete. ${verifyResult?.count || 0} workouts have workout_type_id.`)
    
    return { 
      success: true, 
      message: `Migration completed. ${migratedCount} workouts migrated, ${verifyResult?.count || 0} total with type_id.` 
    }
  } catch (error) {
    console.error('Migration failed:', error)
    return { 
      success: false, 
      message: `Migration failed: ${error instanceof Error ? error.message : String(error)}` 
    }
  }
}

export async function handleMigration(request: Request, env: Env): Promise<Response> {
  const result = await runMigration(env)
  
  if (result.success) {
    return Response.json({ success: true, message: result.message })
  } else {
    return Response.json({ success: false, message: result.message }, { status: 500 })
  }
}
