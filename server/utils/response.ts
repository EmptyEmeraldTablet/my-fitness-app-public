/**
 * 响应优化工具
 * 提供压缩、条件请求、缓存头等功能
 */

/**
 * 设置标准缓存头
 */
export function setCacheHeaders(
  response: Response,
  options: {
    maxAge?: number // 秒
    sMaxAge?: number // CDN 缓存时间
    staleWhileRevalidate?: number
    public?: boolean
  }
): Response {
  const headers = new Headers(response.headers)
  
  const directives: string[] = []
  
  if (options.public) {
    directives.push('public')
  }
  
  if (options.maxAge !== undefined) {
    directives.push(`max-age=${options.maxAge}`)
  }
  
  if (options.sMaxAge !== undefined) {
    directives.push(`s-maxage=${options.sMaxAge}`)
  }
  
  if (options.staleWhileRevalidate !== undefined) {
    directives.push(`stale-while-revalidate=${options.staleWhileRevalidate}`)
  }
  
  headers.set('Cache-Control', directives.join(', '))
  
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

/**
 * 生成 ETag
 */
export function generateETag(content: string): string {
  // 简单的哈希函数
  let hash = 0
  for (let i = 0; i < content.length; i++) {
    const char = content.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }
  return `"${Math.abs(hash).toString(36)}"`
}

/**
 * 检查条件请求
 */
export function checkConditionalRequest(
  request: Request,
  etag: string,
  lastModified?: Date
): Response | null {
  const ifNoneMatch = request.headers.get('If-None-Match')
  const ifModifiedSince = request.headers.get('If-Modified-Since')
  
  // 检查 ETag
  if (ifNoneMatch && ifNoneMatch === etag) {
    return new Response(null, {
      status: 304,
      headers: {
        'ETag': etag,
      },
    })
  }
  
  // 检查 Last-Modified
  if (ifModifiedSince && lastModified) {
    const modifiedSinceTime = new Date(ifModifiedSince).getTime()
    if (lastModified.getTime() <= modifiedSinceTime) {
      return new Response(null, {
        status: 304,
        headers: {
          'Last-Modified': lastModified.toUTCString(),
        },
      })
    }
  }
  
  return null
}

/**
 * 创建带条件请求支持的 JSON 响应
 */
export function jsonResponseWithETag(
  data: unknown,
  options?: {
    status?: number
    lastModified?: Date
    cacheControl?: string
  }
): Response {
  const content = JSON.stringify(data)
  const etag = generateETag(content)
  
  const headers = new Headers({
    'Content-Type': 'application/json',
    'ETag': etag,
  })
  
  if (options?.lastModified) {
    headers.set('Last-Modified', options.lastModified.toUTCString())
  }
  
  if (options?.cacheControl) {
    headers.set('Cache-Control', options.cacheControl)
  }
  
  return new Response(content, {
    status: options?.status || 200,
    headers,
  })
}

/**
 * 优化静态资源响应
 */
export function optimizeStaticResponse(
  response: Response,
  resourceType: 'js' | 'css' | 'image' | 'font'
): Response {
  const headers = new Headers(response.headers)
  
  // 根据资源类型设置不同的缓存策略
  const cacheConfig = {
    js: 'public, max-age=31536000, immutable', // 1年,不变
    css: 'public, max-age=31536000, immutable',
    image: 'public, max-age=31536000, immutable',
    font: 'public, max-age=31536000, immutable',
  }
  
  headers.set('Cache-Control', cacheConfig[resourceType])
  
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

/**
 * 批量响应优化
 */
export function optimizeResponse(
  response: Response,
  options: {
    enableCache?: boolean
    maxAge?: number
    enableETag?: boolean
    enableCORS?: boolean
  } = {}
): Response {
  const headers = new Headers(response.headers)
  
  // 启用缓存
  if (options.enableCache && options.maxAge) {
    headers.set('Cache-Control', `public, max-age=${options.maxAge}`)
  }
  
  // 启用 CORS
  if (options.enableCORS) {
    headers.set('Access-Control-Allow-Origin', '*')
    headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
    headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  }
  
  // 安全头
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('X-Frame-Options', 'DENY')
  headers.set('X-XSS-Protection', '1; mode=block')
  
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}
