/**
 * Cloudflare Cache API 缓存工具
 * 用于缓存 API 响应,减少 D1 数据库查询
 */

export interface CacheOptions {
  ttl?: number // 缓存时间(秒)
  cacheKey?: string // 自定义缓存键
  bypassCache?: boolean // 是否跳过缓存
  tags?: string[] // 缓存标签,用于批量失效
}

export class CacheManager {
  private cache: Cache
  private readonly defaultTTL = 300 // 5分钟

  constructor() {
    this.cache = caches.default
  }

  /**
   * 生成缓存键
   */
  private generateCacheKey(request: Request, customKey?: string): string {
    if (customKey) {
      return `https://cache.internal/${customKey}`
    }
    return request.url
  }

  /**
   * 从缓存获取响应
   */
  async get(request: Request, options?: CacheOptions): Promise<Response | null> {
    if (options?.bypassCache) return null

    const cacheKey = this.generateCacheKey(request, options?.cacheKey)
    const cacheRequest = new Request(cacheKey, request)
    
    const cached = await this.cache.match(cacheRequest)
    
    if (cached) {
      // 检查是否过期
      const cacheTime = cached.headers.get('X-Cache-Time')
      const ttl = options?.ttl || this.defaultTTL
      
      if (cacheTime) {
        const age = (Date.now() - parseInt(cacheTime)) / 1000
        if (age > ttl) {
          await this.cache.delete(cacheRequest)
          return null
        }
      }
      
      return new Response(cached.body, {
        status: cached.status,
        statusText: cached.statusText,
        headers: {
          ...Object.fromEntries(cached.headers.entries()),
          'X-Cache': 'HIT',
        },
      })
    }
    
    return null
  }

  /**
   * 设置缓存
   */
  async put(
    request: Request,
    response: Response,
    options?: CacheOptions
  ): Promise<void> {
    if (options?.bypassCache || response.status !== 200) return

    const cacheKey = this.generateCacheKey(request, options?.cacheKey)
    const cacheRequest = new Request(cacheKey, request)
    
    // 克隆响应并添加缓存元数据
    const headers = new Headers(response.headers)
    headers.set('X-Cache-Time', Date.now().toString())
    headers.set('Cache-Control', `max-age=${options?.ttl || this.defaultTTL}`)
    
    if (options?.tags) {
      headers.set('X-Cache-Tags', options.tags.join(','))
    }

    const cachedResponse = new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    })

    await this.cache.put(cacheRequest, cachedResponse)
  }

  /**
   * 删除特定缓存
   */
  async delete(request: Request, customKey?: string): Promise<boolean> {
    const cacheKey = this.generateCacheKey(request, customKey)
    const cacheRequest = new Request(cacheKey, request)
    return await this.cache.delete(cacheRequest)
  }

  /**
   * 使缓存失效(通过标签)
   */
  async invalidateByTags(tags: string[]): Promise<void> {
    // 注意: Cache API 不支持按标签查询,这里需要维护一个标签索引
    // 实际应用中可以使用 KV 存储标签映射
    console.log(`Invalidating cache for tags: ${tags.join(', ')}`)
  }

  /**
   * 包装请求处理器,自动处理缓存
   */
  async wrap<T>(
    request: Request,
    handler: () => Promise<Response>,
    options?: CacheOptions
  ): Promise<Response> {
    // 尝试从缓存获取
    const cached = await this.get(request, options)
    if (cached) {
      return cached
    }

    // 执行处理器
    const response = await handler()

    // 只缓存成功的 GET 请求
    if (request.method === 'GET' && response.ok) {
      // 克隆响应用于缓存
      const responseClone = response.clone()
      // 异步缓存,不阻塞响应
      void this.put(request, responseClone, options)
    }

    // 添加缓存未命中标记
    const headers = new Headers(response.headers)
    headers.set('X-Cache', 'MISS')
    
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    })
  }
}

/**
 * 创建带缓存的 JSON 响应
 */
export function cachedJsonResponse(
  data: unknown,
  options?: {
    status?: number
    ttl?: number
    tags?: string[]
  }
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json',
    'Cache-Control': `public, max-age=${options?.ttl || 300}`,
    'X-Cache-Time': Date.now().toString(),
  })

  if (options?.tags) {
    headers.set('X-Cache-Tags', options.tags.join(','))
  }

  return new Response(JSON.stringify(data), {
    status: options?.status || 200,
    headers,
  })
}
