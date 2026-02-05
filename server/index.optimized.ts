/**
 * 优化后的服务器入口文件
 * 集成了缓存、响应优化等功能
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

import { CacheManager } from './utils/cache'
import { optimizeResponse, checkConditionalRequest, generateETag } from './utils/response'

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const cache = new CacheManager()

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
                message: '登录失败，请检查 KV namespace 配置是否正确'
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

      // auth/check 可以缓存短时间
      if (pathname === '/auth/check' && request.method === 'GET') {
        return cache.wrap(
          request,
          async () => {
            const result = await checkAuth(request, env)
            return Response.json({ authenticated: result.success })
          },
          { ttl: 30 } // 30秒缓存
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

      // GET 请求使用缓存
      if (request.method === 'GET') {
        // 检查条件请求
        const cachedResponse = await cache.get(request, { ttl: 300 })
        if (cachedResponse) {
          const content = await cachedResponse.text()
          const etag = generateETag(content)
          
          const conditionalResponse = checkConditionalRequest(request, etag)
          if (conditionalResponse) {
            return conditionalResponse
          }
          
          return cachedResponse
        }

        // workouts 查询 - 缓存 5 分钟
        if (pathname === '/workouts') {
          return cache.wrap(
            request,
            () => handleGetWorkouts(request, env),
            { ttl: 300, tags: ['workouts'] }
          )
        }

        const workoutMatch = pathname.match(/^\/workouts\/(\d+)$/)
        if (workoutMatch && request.method === 'GET') {
          const id = parseInt(workoutMatch[1])
          return cache.wrap(
            request,
            () => handleGetWorkout(request, env, id),
            { ttl: 300, tags: ['workouts'] }
          )
        }

        // stats - 缓存 10 分钟
        if (pathname === '/stats') {
          return cache.wrap(
            request,
            () => handleGetStats(request, env),
            { ttl: 600, tags: ['stats', 'workouts'] }
          )
        }

        // workout-types - 缓存 30 分钟(变化较少)
        if (pathname === '/workout-types') {
          return cache.wrap(
            request,
            () => handleGetWorkoutTypes(request, env),
            { ttl: 1800, tags: ['workout-types'] }
          )
        }

        // plans - 缓存 5 分钟
        if (pathname === '/plans') {
          return cache.wrap(
            request,
            () => handleGetPlans(request, env),
            { ttl: 300, tags: ['plans'] }
          )
        }

        if (pathname === '/plans/predicted') {
          return cache.wrap(
            request,
            () => handleGetPlannedWorkouts(request, env),
            { ttl: 300, tags: ['plans'] }
          )
        }

        // compliance - 缓存 5 分钟
        if (pathname === '/compliance') {
          return cache.wrap(
            request,
            () => handleGetComplianceRecords(request, env),
            { ttl: 300, tags: ['compliance'] }
          )
        }

        // rest-days - 缓存 10 分钟
        if (pathname === '/rest-days') {
          return cache.wrap(
            request,
            () => handleGetRestDays(request, env),
            { ttl: 600, tags: ['rest-days'] }
          )
        }

        const checkRestDayMatch = pathname.match(/^\/rest-days\/check\/(\d{4}-\d{2}-\d{2})$/)
        if (checkRestDayMatch) {
          return cache.wrap(
            request,
            () => handleCheckRestDay(request, env, checkRestDayMatch[1]),
            { ttl: 600, tags: ['rest-days'] }
          )
        }

        // lunar-markers - 缓存 30 分钟
        if (pathname === '/lunar-markers') {
          return cache.wrap(
            request,
            () => handleGetLunarMarkers(request, env),
            { ttl: 1800, tags: ['lunar-markers'] }
          )
        }

        if (pathname === '/lunar-markers/dates') {
          return cache.wrap(
            request,
            () => handleGetLunarMarkerDates(request, env),
            { ttl: 1800, tags: ['lunar-markers'] }
          )
        }
      }

      // 写操作处理(POST/PUT/DELETE) - 不缓存,但需要清除相关缓存
      if (pathname === '/workouts' && request.method === 'POST') {
        const response = await handleCreateWorkout(request, env)
        // TODO: 清除 workouts 相关缓存
        return response
      }

      const workoutMatch = pathname.match(/^\/workouts\/(\d+)$/)
      if (workoutMatch) {
        const id = parseInt(workoutMatch[1])

        if (request.method === 'PUT') {
          const response = await handleUpdateWorkout(request, env, id)
          // TODO: 清除特定 workout 缓存
          return response
        }
        if (request.method === 'DELETE') {
          const response = await handleDeleteWorkout(request, env, id)
          // TODO: 清除特定 workout 缓存
          return response
        }
      }

      if (pathname === '/stats' && request.method === 'POST') {
        return handleGetStats(request, env)
      }

      if (pathname === '/plans' && request.method === 'POST') {
        return handleCreatePlan(request, env)
      }

      if (pathname === '/compliance' && request.method === 'POST') {
        return handleCreateComplianceRecord(request, env)
      }

      const planMatch = pathname.match(/^\/plans\/(\d+)$/)
      if (planMatch) {
        const id = parseInt(planMatch[1])

        if (request.method === 'PUT') {
          return handleUpdatePlan(request, env, id)
        }
        if (request.method === 'DELETE') {
          return handleDeletePlan(request, env, id)
        }
      }

      if (pathname === '/rest-days' && request.method === 'POST') {
        return handleCreateRestDay(request, env)
      }

      const restDayMatch = pathname.match(/^\/rest-days\/(\d+)$/)
      if (restDayMatch) {
        const id = parseInt(restDayMatch[1])

        if (request.method === 'DELETE') {
          return handleDeleteRestDay(request, env, id)
        }
      }

      if (pathname === '/lunar-markers' && request.method === 'POST') {
        return handleCreateLunarMarker(request, env)
      }

      const lunarMarkerMatch = pathname.match(/^\/lunar-markers\/(\d+)$/)
      if (lunarMarkerMatch) {
        const id = parseInt(lunarMarkerMatch[1])

        if (request.method === 'PUT') {
          return handleUpdateLunarMarker(request, env, id)
        }
        if (request.method === 'DELETE') {
          return handleDeleteLunarMarker(request, env, id)
        }
      }

      if (pathname === '/workout-types' && request.method === 'POST') {
        return handleCreateWorkoutType(request, env)
      }

      const workoutTypeMatch = pathname.match(/^\/workout-types\/(\d+)$/)
      if (workoutTypeMatch) {
        const id = parseInt(workoutTypeMatch[1])

        if (request.method === 'PUT') {
          return handleUpdateWorkoutType(request, env, id)
        }
        if (request.method === 'DELETE') {
          return handleDeleteWorkoutType(request, env, id)
        }
      }

      return new Response('Not Found', { status: 404 })
    }

    // 静态资源请求 - 让 Cloudflare 自动处理并缓存
    return new Response('Not Found', { status: 404 })
  },
} satisfies ExportedHandler<Env>
