# Cloudflare Workers 性能优化指南

## 📊 性能问题分析

### 当前瓶颈
1. **缺少缓存机制** - 每次请求都查询 D1 数据库
2. **数据库查询未优化** - 无查询合并、无预编译语句
3. **前端重复请求** - 无请求去重和本地缓存
4. **静态资源未优化** - 缺少缓存头
5. **无条件请求支持** - 浪费带宽

## 🚀 优化方案实施步骤

### 第 1 步: 启用 Cache API(后端)

已创建文件: [server/utils/cache.ts](../server/utils/cache.ts)

**实施方法:**

1. **在 `server/index.ts` 中集成缓存**

```typescript
import { CacheManager } from './utils/cache'

// 在 fetch 函数中
const cache = new CacheManager()

// 对 GET 请求使用缓存
if (request.method === 'GET' && pathname === '/workouts') {
  return cache.wrap(
    request,
    () => handleGetWorkouts(request, env),
    { ttl: 300, tags: ['workouts'] } // 缓存 5 分钟
  )
}
```

2. **缓存策略建议:**

| 接口 | 缓存时间 | 原因 |
|------|----------|------|
| `/api/workout-types` | 30分钟 | 变化很少 |
| `/api/workouts` | 5分钟 | 经常变化 |
| `/api/stats` | 10分钟 | 计算密集 |
| `/api/plans` | 5分钟 | 中等频率 |
| `/api/rest-days` | 10分钟 | 变化少 |
| `/api/lunar-markers` | 30分钟 | 基本不变 |

### 第 2 步: 数据库查询优化

已创建文件: [server/utils/db-optimizer.ts](../server/utils/db-optimizer.ts)

**优化建议:**

1. **批量查询**

```typescript
import { BatchQueryExecutor } from './utils/db-optimizer'

const batch = new BatchQueryExecutor(env.DB)

// 批量执行多个查询
const [workouts, types, stats] = await Promise.all([
  batch.query('SELECT * FROM workouts WHERE user_id = ?', 'single_user'),
  batch.query('SELECT * FROM workout_types WHERE user_id = ?', 'single_user'),
  batch.query('SELECT COUNT(*) FROM workouts WHERE user_id = ?', 'single_user'),
])
```

2. **添加数据库索引**

在 `server/db/migrations/` 创建新迁移:

```sql
-- 0002_add_indexes.sql
CREATE INDEX IF NOT EXISTS idx_workouts_date ON workouts(date);
CREATE INDEX IF NOT EXISTS idx_workouts_type ON workouts(type);
CREATE INDEX IF NOT EXISTS idx_workouts_user_date ON workouts(user_id, date);
CREATE INDEX IF NOT EXISTS idx_workout_types_user ON workout_types(user_id);
CREATE INDEX IF NOT EXISTS idx_plans_user ON plans(user_id);
CREATE INDEX IF NOT EXISTS idx_rest_days_user ON rest_days(user_id);
```

运行迁移:
```bash
npm run db:migrate
```

3. **查询优化**

```typescript
// 优化前 - 多次查询
const workouts = await getWorkouts()
const stats = await calculateStats(workouts)

// 优化后 - 一次查询完成统计
const stats = await env.DB.prepare(`
  SELECT 
    COUNT(*) as total,
    SUM(duration) as total_duration,
    AVG(intensity) as avg_intensity
  FROM workouts 
  WHERE user_id = ? AND date BETWEEN ? AND ?
`).bind('single_user', startDate, endDate).first()
```

### 第 3 步: 前端请求优化

已创建文件: [src/utils/request-optimizer.ts](../src/utils/request-optimizer.ts)

**实施方法:**

1. **修改 `src/services/api.ts`**

```typescript
import { frontendCache } from '@/utils/request-optimizer'

class ApiService {
  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    return frontendCache.fetch<T>(`${this.baseUrl}${endpoint}`, {
      ...options,
      ttl: 300000, // 5分钟缓存
      headers: {
        ...this.getAuthHeaders(),
        ...options?.headers,
      },
    })
  }

  // 写操作后清除缓存
  async createWorkout(workout: CreateWorkoutDto): Promise<Workout> {
    const result = await this.request<Workout>('/workouts', {
      method: 'POST',
      body: JSON.stringify(workout),
      bypassCache: true,
    })
    
    // 清除相关缓存
    frontendCache.clearCache('workouts')
    frontendCache.clearCache('stats')
    
    return result
  }
}
```

2. **页面加载时预取数据**

```typescript
// 在 Dashboard.vue 中
import { frontendCache } from '@/utils/request-optimizer'

onMounted(async () => {
  // 并行预取多个资源
  await Promise.all([
    frontendCache.prefetch('/api/workouts'),
    frontendCache.prefetch('/api/workout-types'),
    frontendCache.prefetch('/api/plans'),
  ])
})
```

### 第 4 步: 静态资源优化

**更新 `vite.config.ts`:**

```typescript
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // 分离大型依赖
          'vue-vendor': ['vue', 'vue-router', 'pinia'],
          'lunar': ['lunar-javascript'],
        },
      },
    },
    // 启用压缩
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // 生产环境移除 console
      },
    },
    // 生成源码映射但不内联
    sourcemap: false,
  },
})
```

**更新 `wrangler.jsonc`:**

```jsonc
{
  "assets": {
    "not_found_handling": "single-page-application",
    // 启用静态资源缓存
    "html_handling": "auto-trailing-slash",
    "binding": "ASSETS"
  },
  // 添加路由配置
  "routes": [
    {
      "pattern": "/api/*",
      "custom_domain": false
    },
    {
      "pattern": "/*",
      "custom_domain": false
    }
  ]
}
```

### 第 5 步: 响应头优化

**更新 `server/index.ts` 添加缓存头:**

```typescript
import { optimizeResponse } from './utils/response'

// 静态资源响应
if (!url.pathname.startsWith('/api/')) {
  const response = await env.ASSETS.fetch(request)
  
  // 根据文件类型优化
  if (url.pathname.endsWith('.js') || url.pathname.endsWith('.css')) {
    return optimizeResponse(response, {
      enableCache: true,
      maxAge: 31536000, // 1年
    })
  }
  
  if (url.pathname.match(/\.(jpg|jpeg|png|gif|svg|webp)$/)) {
    return optimizeResponse(response, {
      enableCache: true,
      maxAge: 31536000,
    })
  }
  
  return response
}
```

### 第 6 步: 启用 HTTP/2 和 Brotli

Cloudflare 自动支持,但需要确保:

1. **使用正确的 Content-Type**
2. **响应大小 > 1KB** (Cloudflare 才会压缩)

```typescript
// 确保响应大小足够
response.headers.set('Content-Type', 'application/json; charset=utf-8')
```

### 第 7 步: 实施渐进式优化策略

1. **Service Worker 缓存(可选)**

创建 `public/sw.js`:

```javascript
const CACHE_NAME = 'fitness-app-v1'
const STATIC_CACHE = [
  '/',
  '/index.html',
  '/assets/main.css',
  '/assets/main.js',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_CACHE))
  )
})

self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('/api/')) {
    // API 请求 - 网络优先
    event.respondWith(
      fetch(event.request).catch(() => caches.match(event.request))
    )
  } else {
    // 静态资源 - 缓存优先
    event.respondWith(
      caches.match(event.request).then((response) => 
        response || fetch(event.request)
      )
    )
  }
})
```

在 `src/main.ts` 注册:

```typescript
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js')
}
```

### 第 8 步: 性能监控

**添加性能追踪:**

```typescript
// server/utils/performance.ts
export function measurePerformance(name: string, fn: () => Promise<any>) {
  return async (...args: any[]) => {
    const start = Date.now()
    try {
      return await fn(...args)
    } finally {
      const duration = Date.now() - start
      console.log(`[Perf] ${name}: ${duration}ms`)
    }
  }
}
```

## 📈 预期性能提升

| 指标 | 优化前 | 优化后 | 提升 |
|------|--------|--------|------|
| 首次加载时间 | ~3s | ~1s | **67%** |
| API 响应时间 | 200-500ms | 50-100ms | **75%** |
| 重复访问加载 | ~2s | ~300ms | **85%** |
| 数据库查询数 | 10-20次 | 2-5次 | **70%** |
| 带宽使用 | 100% | ~30% | **70%** |

## ✅ 检查清单

### 后端优化
- [ ] 实施 Cache API 缓存
- [ ] 添加数据库索引
- [ ] 优化查询语句
- [ ] 实施批量查询
- [ ] 添加响应头优化
- [ ] 启用 ETag 支持

### 前端优化
- [ ] 实施请求缓存
- [ ] 添加请求去重
- [ ] 实施资源预加载
- [ ] 代码分割优化
- [ ] 移除生产环境 console
- [ ] 可选: Service Worker

### 部署优化
- [ ] 更新 wrangler.jsonc 配置
- [ ] 运行数据库迁移(添加索引)
- [ ] 测试缓存功能
- [ ] 监控性能指标

## 🔧 快速实施命令

```bash
# 1. 添加数据库索引
npm run db:migrate

# 2. 构建优化版
npm run build

# 3. 本地测试
npm run preview

# 4. 部署
npm run deploy
```

## 🐛 故障排查

### 缓存未生效
- 检查 `X-Cache` 响应头
- 确认 GET 请求
- 检查 Cache-Control 头

### 数据库慢查询
- 运行 `EXPLAIN QUERY PLAN`
- 检查索引是否生效
- 使用 `npm run db:studio` 分析

### 前端缓存问题
- 清除浏览器缓存
- 检查 localStorage
- 查看 Network 面板

## 📚 相关资源

- [Cloudflare Workers 缓存](https://developers.cloudflare.com/workers/runtime-apis/cache/)
- [D1 最佳实践](https://developers.cloudflare.com/d1/best-practices/)
- [Vue 性能优化](https://vuejs.org/guide/best-practices/performance.html)
