/**
 * 使用 KV 缓存优化的服务器入口文件
 * 利用现有的 KV namespace 或新建的 CACHE KV
 */

import type { Env } from './handlers/auth'
import { checkAuth, createSession } from './handlers/auth'
import { handleMigration } from './handlers/migration'
import {
  handleGetWorkouts,
  handleGetWorkout,
  handleCreateWorkout,
  handleUpdateWorkout,
  handleDeleteWorkout
} from './handlers/workouts'
import {
  handleGetWorkoutTypes,
  handleCreateWorkoutType,
  handleUpdateWorkoutType,
  handleDeleteWorkoutType,
} from './handlers/workout-types'
import { handleGetStats } from './handlers/stats'
import {
  handleGetPlans,
  handleCreatePlan,
  handleUpdatePlan,
  handleDeletePlan,
  handleGetPlannedWorkouts,
  handleGetComplianceRecords,
  handleCreateComplianceRecord,
} from './handlers/plans'
import {
  handleGetRestDays,
  handleCreateRestDay,
  handleDeleteRestDay,
  handleCheckRestDay,
} from './handlers/restdays'
import {
  handleGetLunarMarkers,
  handleCreateLunarMarker,
  handleUpdateLunarMarker,
  handleDeleteLunarMarker,
  handleGetLunarMarkerDates,
} from './handlers/lunar-markers'

import { KVCacheManager, createCacheKey } from './utils/kv-cache'

// 扩展 Env 类型以包含可选的 CACHE KV
interface EnvWithCache extends Env {
  CACHE?: KVNamespace // 可选的专用缓存 KV
}

export default {
  async fetch(request: Request, env: EnvWithCache): Promise<Response> {
    const url = new URL(request.url)
    
    // 使用 CACHE KV(如果存在) 或复用 SESSIONS KV
    const kvCache = new KVCacheManager(env.CACHE || env.SESSIONS)

    // CORS 预检请求
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Max-Age': '86400',
        },
      })
    }

    // API 路由处理
    if (url.pathname.startsWith('/api/')) {
      const pathname = url.pathname.slice(4)

      // 登录不需要缓存
      if (pathname === '/auth/login' && request.method === 'POST') {
        try {
          const body = await request.json() as { password?: string; rememberMe?: boolean }
          const password = body.password

          if (!password) {
            return Response.json({ success: false, message: '密码不能为空' }, { status: 400 })
          }

          if (password === env.ADMIN_PASSWORD) {
            try {
              const token = await createSession(env)
              return Response.json({ success: true, token })
            } catch (sessionError) {
              console.error('Session creation error:', sessionError)
              return Response.json({ 
                success: false, 
                message: '登录失败，请检查 KV namespace 配置'
              }, { status: 500 })
            }
          } else {
            return Response.json({ success: false, message: '密码错误' }, { status: 401 })
          }
        } catch (e) {
          console.error('Login error:', e)
          return Response.json({ success: false, message: '请求格式错误' }, { status: 400 })
        }
      }

      if (pathname === '/auth/logout' && request.method === 'POST') {
        const authHeader = request.headers.get('Authorization')
        if (authHeader?.startsWith('Bearer ')) {
          const token = authHeader.slice(7)
          await env.SESSIONS.delete(token)
        }
        return Response.json({ success: true })
      }

      // auth/check 缓存 30 秒
      if (pathname === '/auth/check' && request.method === 'GET') {
        const token = request.headers.get('Authorization')?.slice(7) || 'anonymous'
        const cacheKey = createCacheKey('auth:check', { token })
        
        return kvCache.wrapResponse(
          cacheKey,
          async () => {
            const result = await checkAuth(request, env)
            return Response.json({ authenticated: result.success })
          },
          { ttl: 30, prefix: 'api:' }
        )
      }

      if (pathname === '/migration/run' && request.method === 'POST') {
        return handleMigration(request, env)
      }

      // 鉴权检查
      const authResult = await checkAuth(request, env)
      if (!authResult.success) {
        return new Response('Unauthorized', { status: 401 })
      }

      // GET 请求使用 KV 缓存
      if (request.method === 'GET') {
        
        // workouts 列表 - 缓存 5 分钟
        if (pathname === '/workouts') {
          const start = url.searchParams.get('start') || ''
          const end = url.searchParams.get('end') || ''
          const type = url.searchParams.get('type') || ''
          const cacheKey = createCacheKey('workouts:list', { start, end, type })
          
          return kvCache.wrapResponse(
            cacheKey,
            () => handleGetWorkouts(request, env),
            { ttl: 300, prefix: 'api:', tags: ['workouts'] }
          )
        }

        // 单个 workout - 缓存 5 分钟
        const workoutMatch = pathname.match(/^\/workouts\/(\d+)$/)
        if (workoutMatch && request.method === 'GET') {
          const id = parseInt(workoutMatch[1])
          const cacheKey = `workout:${id}`
          
          return kvCache.wrapResponse(
            cacheKey,
            () => handleGetWorkout(request, env, id),
            { ttl: 300, prefix: 'api:', tags: ['workouts', `workout:${id}`] }
          )
        }

        // stats - 缓存 10 分钟
        if (pathname === '/stats') {
          return kvCache.wrapResponse(
            'stats',
            () => handleGetStats(request, env),
            { ttl: 600, prefix: 'api:', tags: ['stats', 'workouts'] }
          )
        }

        // workout-types - 缓存 30 分钟(变化较少)
        if (pathname === '/workout-types') {
          return kvCache.wrapResponse(
            'workout-types',
            () => handleGetWorkoutTypes(request, env),
            { ttl: 1800, prefix: 'api:', tags: ['workout-types'] }
          )
        }

        // plans - 缓存 5 分钟
        if (pathname === '/plans') {
          return kvCache.wrapResponse(
            'plans:list',
            () => handleGetPlans(request, env),
            { ttl: 300, prefix: 'api:', tags: ['plans'] }
          )
        }

        if (pathname === '/plans/predicted') {
          return kvCache.wrapResponse(
            'plans:predicted',
            () => handleGetPlannedWorkouts(request, env),
            { ttl: 300, prefix: 'api:', tags: ['plans'] }
          )
        }

        // compliance - 缓存 5 分钟
        if (pathname === '/compliance') {
          return kvCache.wrapResponse(
            'compliance:list',
            () => handleGetComplianceRecords(request, env),
            { ttl: 300, prefix: 'api:', tags: ['compliance'] }
          )
        }

        // rest-days - 缓存 10 分钟
        if (pathname === '/rest-days') {
          return kvCache.wrapResponse(
            'rest-days:list',
            () => handleGetRestDays(request, env),
            { ttl: 600, prefix: 'api:', tags: ['rest-days'] }
          )
        }

        const checkRestDayMatch = pathname.match(/^\/rest-days\/check\/(\d{4}-\d{2}-\d{2})$/)
        if (checkRestDayMatch) {
          const date = checkRestDayMatch[1]
          const cacheKey = `rest-day:check:${date}`
          
          return kvCache.wrapResponse(
            cacheKey,
            () => handleCheckRestDay(request, env, date),
            { ttl: 600, prefix: 'api:', tags: ['rest-days'] }
          )
        }

        // lunar-markers - 缓存 30 分钟
        if (pathname === '/lunar-markers') {
          return kvCache.wrapResponse(
            'lunar-markers:list',
            () => handleGetLunarMarkers(request, env),
            { ttl: 1800, prefix: 'api:', tags: ['lunar-markers'] }
          )
        }

        if (pathname === '/lunar-markers/dates') {
          return kvCache.wrapResponse(
            'lunar-markers:dates',
            () => handleGetLunarMarkerDates(request, env),
            { ttl: 1800, prefix: 'api:', tags: ['lunar-markers'] }
          )
        }
      }

      // 写操作处理 - 清除相关缓存
      if (pathname === '/workouts' && request.method === 'POST') {
        const response = await handleCreateWorkout(request, env)
        // 清除 workouts 和 stats 相关缓存
        await Promise.all([
          kvCache.deleteByPrefix('api:workouts'),
          kvCache.deleteByPrefix('api:stats'),
        ])
        return response
      }

      const workoutMatch = pathname.match(/^\/workouts\/(\d+)$/)
      if (workoutMatch) {
        const id = parseInt(workoutMatch[1])

        if (request.method === 'PUT') {
          const response = await handleUpdateWorkout(request, env, id)
          // 清除特定 workout 和列表缓存
          await Promise.all([
            kvCache.delete(`workout:${id}`, 'api:'),
            kvCache.deleteByPrefix('api:workouts'),
            kvCache.deleteByPrefix('api:stats'),
          ])
          return response
        }
        
        if (request.method === 'DELETE') {
          const response = await handleDeleteWorkout(request, env, id)
          await Promise.all([
            kvCache.delete(`workout:${id}`, 'api:'),
            kvCache.deleteByPrefix('api:workouts'),
            kvCache.deleteByPrefix('api:stats'),
          ])
          return response
        }
      }

      // stats POST 请求也可以缓存
      if (pathname === '/stats' && request.method === 'POST') {
        const body = await request.clone().json() as { start?: string; end?: string }
        const cacheKey = createCacheKey('stats', body)
        
        return kvCache.wrapResponse(
          cacheKey,
          () => handleGetStats(request, env),
          { ttl: 600, prefix: 'api:', tags: ['stats'] }
        )
      }

      if (pathname === '/plans' && request.method === 'POST') {
        const response = await handleCreatePlan(request, env)
        await kvCache.deleteByPrefix('api:plans')
        return response
      }

      if (pathname === '/compliance' && request.method === 'POST') {
        const response = await handleCreateComplianceRecord(request, env)
        await kvCache.deleteByPrefix('api:compliance')
        return response
      }

      const planMatch = pathname.match(/^\/plans\/(\d+)$/)
      if (planMatch) {
        const id = parseInt(planMatch[1])

        if (request.method === 'PUT') {
          const response = await handleUpdatePlan(request, env, id)
          await kvCache.deleteByPrefix('api:plans')
          return response
        }
        if (request.method === 'DELETE') {
          const response = await handleDeletePlan(request, env, id)
          await kvCache.deleteByPrefix('api:plans')
          return response
        }
      }

      if (pathname === '/rest-days' && request.method === 'POST') {
        const response = await handleCreateRestDay(request, env)
        await kvCache.deleteByPrefix('api:rest-days')
        return response
      }

      const restDayMatch = pathname.match(/^\/rest-days\/(\d+)$/)
      if (restDayMatch) {
        const id = parseInt(restDayMatch[1])

        if (request.method === 'DELETE') {
          const response = await handleDeleteRestDay(request, env, id)
          await kvCache.deleteByPrefix('api:rest-days')
          return response
        }
      }

      if (pathname === '/lunar-markers' && request.method === 'POST') {
        const response = await handleCreateLunarMarker(request, env)
        await kvCache.deleteByPrefix('api:lunar-markers')
        return response
      }

      const lunarMarkerMatch = pathname.match(/^\/lunar-markers\/(\d+)$/)
      if (lunarMarkerMatch) {
        const id = parseInt(lunarMarkerMatch[1])

        if (request.method === 'PUT') {
          const response = await handleUpdateLunarMarker(request, env, id)
          await kvCache.deleteByPrefix('api:lunar-markers')
          return response
        }
        if (request.method === 'DELETE') {
          const response = await handleDeleteLunarMarker(request, env, id)
          await kvCache.deleteByPrefix('api:lunar-markers')
          return response
        }
      }

      if (pathname === '/workout-types' && request.method === 'POST') {
        const response = await handleCreateWorkoutType(request, env)
        await kvCache.deleteByPrefix('api:workout-types')
        return response
      }

      const workoutTypeMatch = pathname.match(/^\/workout-types\/(\d+)$/)
      if (workoutTypeMatch) {
        const id = parseInt(workoutTypeMatch[1])

        if (request.method === 'PUT') {
          const response = await handleUpdateWorkoutType(request, env, id)
          await kvCache.deleteByPrefix('api:workout-types')
          return response
        }
        if (request.method === 'DELETE') {
          const response = await handleDeleteWorkoutType(request, env, id)
          await kvCache.deleteByPrefix('api:workout-types')
          return response
        }
      }

      return new Response('Not Found', { status: 404 })
    }

    return new Response('Not Found', { status: 404 })
  },
} satisfies ExportedHandler<EnvWithCache>
