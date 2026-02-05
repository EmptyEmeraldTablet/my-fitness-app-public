/**
 * 前端请求优化工具
 * 提供请求合并、本地缓存、批量请求等功能
 */

interface CacheEntry<T> {
  data: T
  timestamp: number
  etag?: string
}

/**
 * 前端缓存管理器
 */
export class FrontendCacheManager {
  private cache = new Map<string, CacheEntry<any>>()
  private pendingRequests = new Map<string, Promise<any>>()
  private readonly defaultTTL = 300000 // 5分钟

  /**
   * 带缓存的请求
   */
  async fetch<T>(
    url: string,
    options?: RequestInit & { ttl?: number; bypassCache?: boolean }
  ): Promise<T> {
    const cacheKey = `${url}:${JSON.stringify(options?.body || '')}`
    
    // 跳过缓存
    if (options?.bypassCache || options?.method?.toUpperCase() !== 'GET') {
      return this.fetchWithoutCache<T>(url, options)
    }

    // 检查缓存
    const cached = this.getFromCache<T>(cacheKey, options?.ttl)
    if (cached) {
      console.log(`[Cache] HIT: ${url}`)
      return cached
    }

    // 请求去重 - 如果同样的请求正在进行,等待它完成
    const pending = this.pendingRequests.get(cacheKey)
    if (pending) {
      console.log(`[Request] DEDUP: ${url}`)
      return pending
    }

    // 发起新请求
    console.log(`[Cache] MISS: ${url}`)
    const requestPromise = this.fetchWithETag<T>(url, cacheKey, options)
    this.pendingRequests.set(cacheKey, requestPromise)

    try {
      const data = await requestPromise
      this.setToCache(cacheKey, data)
      return data
    } finally {
      this.pendingRequests.delete(cacheKey)
    }
  }

  /**
   * 带 ETag 的请求
   */
  private async fetchWithETag<T>(
    url: string,
    cacheKey: string,
    options?: RequestInit
  ): Promise<T> {
    const cached = this.cache.get(cacheKey)
    const headers = new Headers(options?.headers)

    // 添加条件请求头
    if (cached?.etag) {
      headers.set('If-None-Match', cached.etag)
    }

    const response = await fetch(url, {
      ...options,
      headers,
    })

    // 304 Not Modified - 使用缓存数据
    if (response.status === 304 && cached) {
      // 更新时间戳
      cached.timestamp = Date.now()
      return cached.data
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const data = await response.json()
    const etag = response.headers.get('ETag')

    // 保存 ETag
    if (etag) {
      this.cache.set(cacheKey, {
        data,
        timestamp: Date.now(),
        etag,
      })
    }

    return data
  }

  /**
   * 不使用缓存的请求
   */
  private async fetchWithoutCache<T>(
    url: string,
    options?: RequestInit
  ): Promise<T> {
    const response = await fetch(url, options)
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    return response.json()
  }

  /**
   * 从缓存获取
   */
  private getFromCache<T>(key: string, ttl?: number): T | null {
    const cached = this.cache.get(key)
    if (!cached) return null

    const age = Date.now() - cached.timestamp
    const maxAge = ttl || this.defaultTTL

    if (age > maxAge) {
      this.cache.delete(key)
      return null
    }

    return cached.data
  }

  /**
   * 设置缓存
   */
  private setToCache<T>(key: string, data: T): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
    })

    // 限制缓存大小
    if (this.cache.size > 50) {
      const firstKey = this.cache.keys().next().value
      if (firstKey) {
        this.cache.delete(firstKey)
      }
    }
  }

  /**
   * 清除缓存
   */
  clearCache(pattern?: string): void {
    if (!pattern) {
      this.cache.clear()
      return
    }

    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        this.cache.delete(key)
      }
    }
  }

  /**
   * 预加载数据
   */
  async prefetch<T>(url: string, options?: RequestInit): Promise<void> {
    try {
      await this.fetch<T>(url, options)
    } catch (error) {
      console.warn(`[Prefetch] Failed: ${url}`, error)
    }
  }
}

/**
 * 批量请求工具
 */
export class BatchRequestManager {
  private queue: Array<{
    url: string
    options?: RequestInit
    resolve: (data: any) => void
    reject: (error: Error) => void
  }> = []
  
  private batchTimeout: number | null = null
  private readonly batchDelay = 50 // ms
  private readonly maxBatchSize = 5

  /**
   * 添加请求到队列
   */
  async request<T>(url: string, options?: RequestInit): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push({ url, options, resolve, reject })

      if (this.queue.length >= this.maxBatchSize) {
        this.executeBatch()
      } else if (!this.batchTimeout) {
        this.batchTimeout = window.setTimeout(() => this.executeBatch(), this.batchDelay)
      }
    })
  }

  /**
   * 执行批量请求
   */
  private async executeBatch() {
    if (this.batchTimeout) {
      clearTimeout(this.batchTimeout)
      this.batchTimeout = null
    }

    const currentBatch = this.queue.splice(0, this.maxBatchSize)
    if (currentBatch.length === 0) return

    console.log(`[Batch] Executing ${currentBatch.length} requests`)

    // 并行执行所有请求
    const promises = currentBatch.map(item =>
      fetch(item.url, item.options)
        .then(async response => {
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`)
          }
          return response.json()
        })
        .then(data => item.resolve(data))
        .catch(error => item.reject(error))
    )

    await Promise.allSettled(promises)

    // 如果还有请求,继续处理
    if (this.queue.length > 0) {
      this.executeBatch()
    }
  }
}

/**
 * 请求节流器
 */
export class RequestThrottler {
  private queue: Array<() => Promise<any>> = []
  private running = 0
  private readonly maxConcurrent: number

  constructor(maxConcurrent: number = 3) {
    this.maxConcurrent = maxConcurrent
  }

  /**
   * 添加请求
   */
  async add<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push(async () => {
        try {
          const result = await fn()
          resolve(result)
        } catch (error) {
          reject(error)
        }
      })
      this.process()
    })
  }

  /**
   * 处理队列
   */
  private async process() {
    if (this.running >= this.maxConcurrent || this.queue.length === 0) {
      return
    }

    this.running++
    const fn = this.queue.shift()!

    try {
      await fn()
    } finally {
      this.running--
      this.process()
    }
  }
}

// 创建全局实例
export const frontendCache = new FrontendCacheManager()
export const batchRequest = new BatchRequestManager()
export const requestThrottler = new RequestThrottler(3)
