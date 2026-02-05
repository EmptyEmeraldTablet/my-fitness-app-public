/**
 * 性能基准测试工具
 * 用于对比优化前后的性能差异
 */

interface BenchmarkResult {
  name: string
  duration: number
  memory?: number
  success: boolean
  error?: string
}

export class PerformanceBenchmark {
  private results: BenchmarkResult[] = []

  /**
   * 获取测试结果
   */
  getResults(): BenchmarkResult[] {
    return [...this.results]
  }

  /**
   * 运行单个测试
   */
  async run(
    name: string,
    fn: () => Promise<void>,
    iterations: number = 1
  ): Promise<BenchmarkResult> {
    console.log(`🧪 Running benchmark: ${name}`)

    const durations: number[] = []
    let success = true
    let error: string | undefined

    for (let i = 0; i < iterations; i++) {
      const start = performance.now()
      
      try {
        await fn()
        const duration = performance.now() - start
        durations.push(duration)
      } catch (e) {
        success = false
        error = e instanceof Error ? e.message : String(e)
        break
      }
    }

    const avgDuration = durations.length > 0
      ? durations.reduce((a, b) => a + b, 0) / durations.length
      : 0

    const result: BenchmarkResult = {
      name,
      duration: avgDuration,
      success,
      error,
    }

    this.results.push(result)
    
    console.log(
      success
        ? `✅ ${name}: ${avgDuration.toFixed(2)}ms (avg of ${iterations})`
        : `❌ ${name}: FAILED - ${error}`
    )

    return result
  }

  /**
   * 对比两个实现
   */
  async compare(
    name: string,
    baseline: () => Promise<void>,
    optimized: () => Promise<void>,
    iterations: number = 10
  ) {
    console.log(`\n📊 Comparing: ${name}`)
    console.log('─'.repeat(50))

    const baselineResult = await this.run(`${name} (baseline)`, baseline, iterations)
    const optimizedResult = await this.run(`${name} (optimized)`, optimized, iterations)

    if (baselineResult.success && optimizedResult.success) {
      const improvement = 
        ((baselineResult.duration - optimizedResult.duration) / baselineResult.duration) * 100
      
      console.log(`\n📈 Improvement: ${improvement.toFixed(1)}%`)
      console.log(
        improvement > 0
          ? `🚀 ${optimizedResult.duration.toFixed(2)}ms faster`
          : `⚠️  ${Math.abs(optimizedResult.duration - baselineResult.duration).toFixed(2)}ms slower`
      )
    }

    console.log('─'.repeat(50))
  }

  /**
   * 生成报告
   */
  report(): string {
    const successCount = this.results.filter(r => r.success).length
    const failCount = this.results.length - successCount

    let report = '\n' + '='.repeat(60) + '\n'
    report += '📊 Performance Benchmark Report\n'
    report += '='.repeat(60) + '\n\n'

    report += `Total Tests: ${this.results.length}\n`
    report += `✅ Passed: ${successCount}\n`
    report += `❌ Failed: ${failCount}\n\n`

    report += 'Results:\n'
    report += '─'.repeat(60) + '\n'

    for (const result of this.results) {
      const status = result.success ? '✅' : '❌'
      report += `${status} ${result.name}: ${result.duration.toFixed(2)}ms\n`
      if (result.error) {
        report += `   Error: ${result.error}\n`
      }
    }

    report += '='.repeat(60) + '\n'

    return report
  }

  /**
   * 清除结果
   */
  clear() {
    this.results = []
  }
}

/**
 * API 性能测试
 */
export async function runApiPerformanceTests() {
  const benchmark = new PerformanceBenchmark()
  const baseUrl = import.meta.env.VITE_API_URL || '/api'

  // 获取认证 token
  const token = localStorage.getItem('auth_token')
  const headers = {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  }

  // 测试 1: 获取锻炼列表
  await benchmark.run(
    'GET /api/workouts',
    async () => {
      await fetch(`${baseUrl}/workouts`, { headers })
    },
    10
  )

  // 测试 2: 获取锻炼类型
  await benchmark.run(
    'GET /api/workout-types',
    async () => {
      await fetch(`${baseUrl}/workout-types`, { headers })
    },
    10
  )

  // 测试 3: 获取统计数据
  await benchmark.run(
    'POST /api/stats',
    async () => {
      await fetch(`${baseUrl}/stats`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          start: '2026-01-01',
          end: '2026-02-05',
        }),
      })
    },
    10
  )

  // 测试 4: 获取计划
  await benchmark.run(
    'GET /api/plans',
    async () => {
      await fetch(`${baseUrl}/plans`, { headers })
    },
    10
  )

  // 测试 5: 并发请求
  await benchmark.run(
    'Concurrent requests (5x)',
    async () => {
      await Promise.all([
        fetch(`${baseUrl}/workouts`, { headers }),
        fetch(`${baseUrl}/workout-types`, { headers }),
        fetch(`${baseUrl}/plans`, { headers }),
        fetch(`${baseUrl}/rest-days`, { headers }),
        fetch(`${baseUrl}/lunar-markers`, { headers }),
      ])
    },
    5
  )

  console.log(benchmark.report())
  return benchmark.getResults()
}

/**
 * 缓存性能测试
 */
export async function runCachePerformanceTests() {
  const benchmark = new PerformanceBenchmark()

  // 测试缓存命中率
  const testCache = async (withCache: boolean) => {
    const url = '/api/workouts?_cache=' + Math.random()
    
    if (!withCache) {
      // 清除缓存
      localStorage.clear()
      sessionStorage.clear()
    }

    const token = localStorage.getItem('auth_token')
    await fetch(url, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
  }

  await benchmark.compare(
    'Cache hit vs miss',
    () => testCache(false), // 无缓存
    () => testCache(true),  // 有缓存
    5
  )

  console.log(benchmark.report())
  return benchmark.getResults()
}

/**
 * 渲染性能测试
 */
export function measureRenderTime(componentName: string) {
  const start = performance.now()
  
  return () => {
    const duration = performance.now() - start
    console.log(`🎨 ${componentName} render: ${duration.toFixed(2)}ms`)
    return duration
  }
}

/**
 * 内存使用监控
 */
export function logMemoryUsage() {
  if ('memory' in performance) {
    const memory = (performance as any).memory
    console.log('💾 Memory Usage:', {
      used: `${(memory.usedJSHeapSize / 1024 / 1024).toFixed(2)} MB`,
      total: `${(memory.totalJSHeapSize / 1024 / 1024).toFixed(2)} MB`,
      limit: `${(memory.jsHeapSizeLimit / 1024 / 1024).toFixed(2)} MB`,
    })
  }
}

// 导出测试函数供控制台调用
if (typeof window !== 'undefined') {
  (window as any).runPerformanceTests = runApiPerformanceTests;
  (window as any).runCacheTests = runCachePerformanceTests;
  (window as any).logMemory = logMemoryUsage;
}
