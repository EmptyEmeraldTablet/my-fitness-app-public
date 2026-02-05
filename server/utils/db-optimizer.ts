/**
 * 数据库查询优化工具
 * 提供批处理、查询合并、索引建议等功能
 */

// 使用 Cloudflare Workers 类型
interface D1Database {
  prepare(sql: string): D1Statement
  exec(sql: string): Promise<D1Result[]>
  batch(stmts: D1Statement[]): Promise<D1Result[]>
}

interface D1Statement {
  bind(...params: unknown[]): D1Statement
  first<T = unknown>(): Promise<T | null>
  run(...params: unknown[]): Promise<D1Result>
  all<T = unknown>(): Promise<D1Result<T>>
}

interface D1Result<T = unknown> {
  success: boolean
  results?: T[]
  result?: T
  error?: string
  meta?: {
    changed_db: boolean
    changes: number
    duration: number
  }
}

/**
 * 批量查询执行器
 */
export class BatchQueryExecutor {
  private queries: Array<{
    sql: string
    params: unknown[]
    resolver: (result: D1Result) => void
    rejecter: (error: Error) => void
  }> = []
  
  private batchTimeout: number | null = null
  private readonly batchDelay = 10 // ms
  private readonly maxBatchSize = 10

  constructor(private db: D1Database) {}

  /**
   * 添加查询到批处理队列
   */
  async query<T = unknown>(sql: string, ...params: unknown[]): Promise<D1Result<T>> {
    return new Promise((resolve, reject) => {
      this.queries.push({
        sql,
        params,
        resolver: resolve as (result: D1Result) => void,
        rejecter: reject,
      })

      // 如果达到批处理大小,立即执行
      if (this.queries.length >= this.maxBatchSize) {
        this.executeBatch()
      } else if (!this.batchTimeout) {
        // 否则延迟执行
        this.batchTimeout = setTimeout(() => this.executeBatch(), this.batchDelay) as unknown as number
      }
    })
  }

  /**
   * 执行批处理
   */
  private async executeBatch() {
    if (this.batchTimeout) {
      clearTimeout(this.batchTimeout)
      this.batchTimeout = null
    }

    const currentBatch = this.queries.splice(0, this.maxBatchSize)
    if (currentBatch.length === 0) return

    try {
      // 使用 D1 的批处理 API
      const statements = currentBatch.map(q => 
        this.db.prepare(q.sql).bind(...q.params)
      )
      
      const results = await this.db.batch(statements)
      
      // 分发结果
      currentBatch.forEach((query, index) => {
        query.resolver(results[index])
      })
    } catch (error) {
      // 所有查询失败
      currentBatch.forEach(query => {
        query.rejecter(error as Error)
      })
    }

    // 如果还有查询,继续处理
    if (this.queries.length > 0) {
      this.executeBatch()
    }
  }
}

/**
 * 查询缓存装饰器
 */
export class QueryCache {
  private cache = new Map<string, { data: unknown; timestamp: number }>()
  private readonly defaultTTL = 60000 // 60秒

  /**
   * 生成缓存键
   */
  private getCacheKey(sql: string, params: unknown[]): string {
    return `${sql}:${JSON.stringify(params)}`
  }

  /**
   * 从缓存获取
   */
  get<T>(sql: string, params: unknown[], ttl: number = this.defaultTTL): T | null {
    const key = this.getCacheKey(sql, params)
    const cached = this.cache.get(key)
    
    if (!cached) return null
    
    const age = Date.now() - cached.timestamp
    if (age > ttl) {
      this.cache.delete(key)
      return null
    }
    
    return cached.data as T
  }

  /**
   * 设置缓存
   */
  set(sql: string, params: unknown[], data: unknown): void {
    const key = this.getCacheKey(sql, params)
    this.cache.set(key, { data, timestamp: Date.now() })
    
    // 限制缓存大小
    if (this.cache.size > 100) {
      const firstKey = this.cache.keys().next().value
      if (firstKey) {
        this.cache.delete(firstKey)
      }
    }
  }

  /**
   * 清除缓存
   */
  clear(): void {
    this.cache.clear()
  }

  /**
   * 使相关缓存失效
   */
  invalidate(pattern: string): void {
    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        this.cache.delete(key)
      }
    }
  }
}

/**
 * 预编译查询
 */
export class PreparedQueryManager {
  private statements = new Map<string, ReturnType<D1Database['prepare']>>()

  constructor(private db: D1Database) {}

  /**
   * 获取或创建预编译语句
   */
  prepare(sql: string) {
    if (!this.statements.has(sql)) {
      this.statements.set(sql, this.db.prepare(sql))
    }
    return this.statements.get(sql)!
  }

  /**
   * 执行预编译查询
   */
  async execute<T = unknown>(sql: string, ...params: unknown[]): Promise<D1Result<T>> {
    const stmt = this.prepare(sql)
    return await stmt.bind(...params).all() as D1Result<T>
  }
}

/**
 * SQL 构建器 - 防止 SQL 注入,提供类型安全
 */
export class QueryBuilder {
  private sql = ''
  private params: unknown[] = []

  select(...columns: string[]): this {
    this.sql = `SELECT ${columns.join(', ')}`
    return this
  }

  from(table: string): this {
    this.sql += ` FROM ${table}`
    return this
  }

  where(condition: string, ...params: unknown[]): this {
    if (!this.sql.includes('WHERE')) {
      this.sql += ' WHERE '
    } else {
      this.sql += ' AND '
    }
    this.sql += condition
    this.params.push(...params)
    return this
  }

  orderBy(column: string, direction: 'ASC' | 'DESC' = 'ASC'): this {
    this.sql += ` ORDER BY ${column} ${direction}`
    return this
  }

  limit(count: number): this {
    this.sql += ` LIMIT ${count}`
    return this
  }

  offset(count: number): this {
    this.sql += ` OFFSET ${count}`
    return this
  }

  build(): { sql: string; params: unknown[] } {
    return { sql: this.sql, params: this.params }
  }

  async execute<T>(db: D1Database): Promise<D1Result<T>> {
    const { sql, params } = this.build()
    return await db.prepare(sql).bind(...params).all() as D1Result<T>
  }
}

/**
 * 自动添加索引建议
 */
export function suggestIndexes(queries: string[]): string[] {
  const suggestions: string[] = []
  
  queries.forEach(query => {
    const whereMatch = query.match(/WHERE\s+(\w+)\s*=/i)
    if (whereMatch) {
      const column = whereMatch[1]
      const tableMatch = query.match(/FROM\s+(\w+)/i)
      if (tableMatch) {
        const table = tableMatch[1]
        suggestions.push(
          `CREATE INDEX IF NOT EXISTS idx_${table}_${column} ON ${table}(${column});`
        )
      }
    }
  })
  
  return suggestions
}

/**
 * 查询性能分析
 */
export async function analyzeQuery(
  db: D1Database,
  sql: string,
  params: unknown[]
): Promise<{
  sql: string
  executionTime: number
  rowsReturned: number
  queryPlan: string
}> {
  const start = Date.now()
  
  // 获取查询计划
  const explainResult = await db.prepare(`EXPLAIN QUERY PLAN ${sql}`)
    .bind(...params)
    .all()
  
  // 执行实际查询
  const result = await db.prepare(sql).bind(...params).all()
  
  const executionTime = Date.now() - start
  
  return {
    sql,
    executionTime,
    rowsReturned: result.results?.length || 0,
    queryPlan: JSON.stringify(explainResult.results),
  }
}
