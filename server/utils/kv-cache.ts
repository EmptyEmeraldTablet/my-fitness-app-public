/**
 * Cloudflare KV 缓存工具
 * 利用 KV Storage 进行数据缓存，比 Cache API 更灵活
 * 支持 TTL、命名空间、批量操作
 */

interface CacheMetadata {
  createdAt: number
  ttl: number
  tags?: string[]
}

export interface KVCacheOptions {
  ttl?: number // 缓存时间(秒)
  prefix?: string // 键前缀，用于命名空间隔离
  tags?: string[] // 标签，用于批量失效
  bypassCache?: boolean // 跳过缓存
}

/**
 * KV 缓存管理器
 * 使用 Cloudflare KV 存储进行缓存
 */
export class KVCacheManager {
  private kv: KVNamespace
  private readonly defaultTTL = 300 // 5分钟
  private readonly defaultPrefix = 'cache:'

  constructor(kv: KVNamespace) {
    this.kv = kv
  }

  /**
   * 生成完整的缓存键
   */
  private getCacheKey(key: string, prefix?: string): string {
    const p = prefix || this.defaultPrefix
    return `${p}${key}`
  }

  /**
   * 从 KV 获取缓存
   */
  async get<T>(key: string, options?: KVCacheOptions): Promise<T | null> {
    if (options?.bypassCache) return null

    try {
      const cacheKey = this.getCacheKey(key, options?.prefix)
      const cached = await this.kv.get(cacheKey, { type: 'json' })

      if (!cached) return null

      // KV 自动处理过期，这里只是双重检查
      const data = cached as any
      if (data && typeof data === 'object' && '_data' in data) {
        return data._data as T
      }

      return cached as T
    } catch (error) {
      console.error('KV cache get error:', error)
      return null
    }
  }

  /**
   * 设置 KV 缓存
   */
  async set<T>(
    key: string,
    value: T,
    options?: KVCacheOptions
  ): Promise<void> {
    if (options?.bypassCache) return

    try {
      const cacheKey = this.getCacheKey(key, options?.prefix)
      const ttl = options?.ttl || this.defaultTTL

      // 包装数据和元数据
      const cacheData = {
        _data: value,
        _meta: {
          createdAt: Date.now(),
          ttl,
          tags: options?.tags,
        } as CacheMetadata,
      }

      // KV put 选项
      const kvOptions: KVNamespacePutOptions = {
        expirationTtl: ttl,
      }

      // 如果有标签，添加到 metadata
      if (options?.tags && options.tags.length > 0) {
        kvOptions.metadata = {
          tags: options.tags,
        }
      }

      await this.kv.put(cacheKey, JSON.stringify(cacheData), kvOptions)
    } catch (error) {
      console.error('KV cache set error:', error)
      // 缓存失败不应该影响主流程
    }
  }

  /**
   * 删除缓存
   */
  async delete(key: string, prefix?: string): Promise<void> {
    try {
      const cacheKey = this.getCacheKey(key, prefix)
      await this.kv.delete(cacheKey)
    } catch (error) {
      console.error('KV cache delete error:', error)
    }
  }

  /**
   * 批量删除缓存(通过前缀)
   */
  async deleteByPrefix(prefix: string): Promise<number> {
    try {
      const fullPrefix = this.getCacheKey('', prefix)
      const list = await this.kv.list({ prefix: fullPrefix })
      
      let deleted = 0
      for (const key of list.keys) {
        await this.kv.delete(key.name)
        deleted++
      }

      return deleted
    } catch (error) {
      console.error('KV cache deleteByPrefix error:', error)
      return 0
    }
  }

  /**
   * 使缓存失效(通过标签)
   * 注意: 需要遍历所有键，性能较低，建议使用前缀
   */
  async invalidateByTags(tags: string[]): Promise<number> {
    try {
      const list = await this.kv.list({ prefix: this.defaultPrefix })
      let deleted = 0

      for (const key of list.keys) {
        // 检查 metadata 中的标签
        if (key.metadata && typeof key.metadata === 'object') {
          const keyTags = (key.metadata as any).tags as string[] | undefined
          if (keyTags && tags.some(tag => keyTags.includes(tag))) {
            await this.kv.delete(key.name)
            deleted++
          }
        }
      }

      return deleted
    } catch (error) {
      console.error('KV cache invalidateByTags error:', error)
      return 0
    }
  }

  /**
   * 包装请求处理器，自动处理缓存
   */
  async wrap<T>(
    key: string,
    handler: () => Promise<T>,
    options?: KVCacheOptions
  ): Promise<T> {
    // 尝试从缓存获取
    const cached = await this.get<T>(key, options)
    if (cached !== null) {
      console.log(`[KV Cache] HIT: ${key}`)
      return cached
    }

    console.log(`[KV Cache] MISS: ${key}`)

    // 执行处理器获取数据
    const data = await handler()

    // 异步缓存，不阻塞响应
    void this.set(key, data, options)

    return data
  }

  /**
   * 包装 Response，自动处理缓存
   */
  async wrapResponse(
    key: string,
    handler: () => Promise<Response>,
    options?: KVCacheOptions
  ): Promise<Response> {
    // 尝试从缓存获取
    const cached = await this.get<{
      body: string
      status: number
      headers: Record<string, string>
    }>(key, options)

    if (cached) {
      console.log(`[KV Cache] HIT: ${key}`)
      const headers = new Headers(cached.headers)
      headers.set('X-Cache', 'HIT')
      headers.set('X-Cache-Source', 'KV')

      return new Response(cached.body, {
        status: cached.status,
        headers,
      })
    }

    console.log(`[KV Cache] MISS: ${key}`)

    // 执行处理器获取响应
    const response = await handler()

    // 只缓存成功的响应
    if (response.ok) {
      const body = await response.text()
      const cacheData = {
        body,
        status: response.status,
        headers: Object.fromEntries(response.headers.entries()),
      }

      // 异步缓存
      void this.set(key, cacheData, options)

      // 返回新响应
      const headers = new Headers(response.headers)
      headers.set('X-Cache', 'MISS')
      headers.set('X-Cache-Source', 'KV')

      return new Response(body, {
        status: response.status,
        headers,
      })
    }

    return response
  }

  /**
   * 获取缓存统计信息
   */
  async getStats(prefix?: string): Promise<{
    totalKeys: number
    prefix: string
  }> {
    try {
      const p = prefix || this.defaultPrefix
      const list = await this.kv.list({ prefix: p })

      return {
        totalKeys: list.keys.length,
        prefix: p,
      }
    } catch (error) {
      console.error('KV cache getStats error:', error)
      return {
        totalKeys: 0,
        prefix: prefix || this.defaultPrefix,
      }
    }
  }

  /**
   * 清空所有缓存(谨慎使用!)
   */
  async clearAll(prefix?: string): Promise<number> {
    return this.deleteByPrefix(prefix || this.defaultPrefix)
  }
}

/**
 * 创建缓存键的辅助函数
 */
export function createCacheKey(
  resource: string,
  params?: Record<string, any>
): string {
  if (!params || Object.keys(params).length === 0) {
    return resource
  }

  // 按键排序以确保一致性
  const sortedParams = Object.keys(params)
    .sort()
    .map(key => `${key}=${params[key]}`)
    .join('&')

  return `${resource}?${sortedParams}`
}

/**
 * 创建带缓存的 JSON 响应
 */
export function cachedJsonResponse(
  data: unknown,
  options?: {
    status?: number
    cacheSource?: 'HIT' | 'MISS'
  }
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json',
    'X-Cache': options?.cacheSource || 'MISS',
    'X-Cache-Source': 'KV',
  })

  return new Response(JSON.stringify(data), {
    status: options?.status || 200,
    headers,
  })
}
