import type { Env } from './handlers/auth'
import { checkAuth, createSession } from './handlers/auth'
import { handleMigration, runMigration } from './handlers/migration'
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

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    if (url.pathname.startsWith('/api/')) {
      const pathname = url.pathname.slice(4)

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
              // 用户友好的错误消息，同时在日志中保留详细信息
              return Response.json({ 
                success: false, 
                message: '登录失败，请检查 KV namespace 配置是否正确（binding 必须为 SESSIONS）'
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

      if (pathname === '/auth/check' && request.method === 'GET') {
        const result = await checkAuth(request, env)
        return Response.json({ authenticated: result.success })
      }

      if (pathname === '/migration/run' && request.method === 'POST') {
        return handleMigration(request, env)
      }

      const authResult = await checkAuth(request, env)
      if (!authResult.success) {
        return new Response('Unauthorized', { status: 401 })
      }

      if (pathname === '/workouts' && request.method === 'GET') {
        return handleGetWorkouts(request, env)
      }

      if (pathname === '/workouts' && request.method === 'POST') {
        return handleCreateWorkout(request, env)
      }

      const workoutMatch = pathname.match(/^\/workouts\/(\d+)$/)
      if (workoutMatch) {
        const id = parseInt(workoutMatch[1])

        if (request.method === 'GET') {
          return handleGetWorkout(request, env, id)
        }
        if (request.method === 'PUT') {
          return handleUpdateWorkout(request, env, id)
        }
        if (request.method === 'DELETE') {
          return handleDeleteWorkout(request, env, id)
        }
      }

      if (pathname === '/stats' && request.method === 'POST') {
        return handleGetStats(request, env)
      }

      if (pathname === '/plans' && request.method === 'GET') {
        return handleGetPlans(request, env)
      }

      if (pathname === '/plans' && request.method === 'POST') {
        return handleCreatePlan(request, env)
      }

      if (pathname === '/plans/predicted' && request.method === 'GET') {
        return handleGetPlannedWorkouts(request, env)
      }

      if (pathname === '/compliance' && request.method === 'GET') {
        return handleGetComplianceRecords(request, env)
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

      if (pathname === '/rest-days' && request.method === 'GET') {
        return handleGetRestDays(request, env)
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

      const checkRestDayMatch = pathname.match(/^\/rest-days\/check\/(\d{4}-\d{2}-\d{2})$/)
      if (checkRestDayMatch && request.method === 'GET') {
        return handleCheckRestDay(request, env, checkRestDayMatch[1])
      }

      if (pathname === '/lunar-markers' && request.method === 'GET') {
        return handleGetLunarMarkers(request, env)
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

      if (pathname === '/lunar-markers/dates' && request.method === 'GET') {
        return handleGetLunarMarkerDates(request, env)
      }

      if (pathname === '/workout-types' && request.method === 'GET') {
        return handleGetWorkoutTypes(request, env)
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

    return new Response('Not Found', { status: 404 })
  },
} satisfies ExportedHandler<Env>
