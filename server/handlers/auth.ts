export interface Env {
  ADMIN_PASSWORD: string
  SESSIONS: KVNamespace
  DB: D1Database
}

interface Session {
  id: string
  userId: string
  expiresAt: number
}

export async function checkAuth(request: Request, env: Env): Promise<{ success: boolean; message?: string }> {
  const authHeader = request.headers.get('Authorization')
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { success: false, message: 'Missing authorization token' }
  }

  const token = authHeader.slice(7)
  
  try {
    const session = await env.SESSIONS.get(token, { type: 'json' }) as Session | null
    
    if (!session) {
      return { success: false, message: 'Invalid token' }
    }

    if (session.expiresAt < Date.now()) {
      await env.SESSIONS.delete(token)
      return { success: false, message: 'Token expired' }
    }

    return { success: true }
  } catch (e) {
    return { success: false, message: 'Auth check failed' }
  }
}

export async function createSession(env: Env, userId: string = 'admin'): Promise<string> {
  const token = crypto.randomUUID()
  const session: Session = {
    id: token,
    userId,
    expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
  }

  await env.SESSIONS.put(token, JSON.stringify(session), {
    expiration: Math.floor(session.expiresAt / 1000),
  })

  return token
}
