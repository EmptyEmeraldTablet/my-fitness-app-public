# Cloudflare Workers 优化配置对比

## 📋 优化前后对比

### wrangler.jsonc 优化

#### 优化前
```jsonc
{
  "name": "my-fitness-app",
  "compatibility_date": "2026-01-31",
  "main": "server/index.ts",
  "assets": {
    "not_found_handling": "single-page-application"
  }
}
```

#### 优化后
```jsonc
{
  "name": "my-fitness-app",
  "compatibility_date": "2026-01-31",
  "main": "server/index.ts",
  "assets": {
    "not_found_handling": "single-page-application",
    "html_handling": "auto-trailing-slash"
  },
  // 启用 Smart Placement (自动选择最近的数据中心)
  "placement": {
    "mode": "smart"
  },
  // 设置限制
  "limits": {
    "cpu_ms": 50 // 每个请求 CPU 时间限制
  }
}
```

### Vite 构建配置优化

#### vite.config.ts 优化
```typescript
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { cloudflare } from "@cloudflare/vite-plugin"
import { visualizer } from 'rollup-plugin-visualizer' // 分析包大小

export default defineConfig({
  plugins: [
    vue(),
    tailwindcss(),
    cloudflare(),
  ],
  build: {
    // 启用代码分割
    rollupOptions: {
      output: {
        manualChunks: {
          'vue-vendor': ['vue', 'vue-router', 'pinia'],
          'lunar': ['lunar-javascript'],
          'vueuse': ['@vueuse/core'],
        },
      },
    },
    // 压缩优化
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // 生产环境移除 console
        drop_debugger: true,
        pure_funcs: ['console.log'], // 移除特定函数调用
      },
    },
    // 减小 chunk 大小
    chunkSizeWarningLimit: 500, // KB
    // 生产环境不生成 sourcemap
    sourcemap: false,
    // CSS 代码分割
    cssCodeSplit: true,
    // 设置目标浏览器
    target: 'es2020',
  },
  // 优化依赖预构建
  optimizeDeps: {
    include: ['vue', 'vue-router', 'pinia', '@vueuse/core'],
    exclude: ['lunar-javascript'], // 大型库按需加载
  },
})
```

### 前端代码优化

#### 路由懒加载 (router/index.ts)

```typescript
// 优化前
import HomeView from '@/views/HomeView.vue'
import Dashboard from '@/views/Dashboard.vue'

const routes = [
  { path: '/', component: HomeView },
  { path: '/dashboard', component: Dashboard },
]

// 优化后 - 路由懒加载
const routes = [
  {
    path: '/',
    component: () => import('@/views/HomeView.vue'),
  },
  {
    path: '/dashboard',
    component: () => import('@/views/Dashboard.vue'),
  },
  {
    path: '/about',
    component: () => import('@/views/AboutView.vue'),
  },
]
```

#### 组件懒加载

```vue
<!-- 优化前 -->
<script setup>
import WorkoutFormModal from '@/components/WorkoutFormModal.vue'
import WorkoutList from '@/components/WorkoutList.vue'
</script>

<!-- 优化后 -->
<script setup>
import { defineAsyncComponent } from 'vue'

const WorkoutFormModal = defineAsyncComponent(
  () => import('@/components/WorkoutFormModal.vue')
)
const WorkoutList = defineAsyncComponent(
  () => import('@/components/WorkoutList.vue')
)
</script>
```

#### API 调用优化 (services/api.ts)

```typescript
// 优化前 - 每次都请求
async getWorkouts(): Promise<Workout[]> {
  return this.request<Workout[]>('/workouts')
}

// 优化后 - 带缓存
import { frontendCache } from '@/utils/request-optimizer'

async getWorkouts(params?: { 
  start?: string; 
  end?: string; 
  type?: string;
  bypassCache?: boolean 
}): Promise<Workout[]> {
  const searchParams = new URLSearchParams()
  if (params?.start) searchParams.set('start', params.start)
  if (params?.end) searchParams.set('end', params.end)
  if (params?.type) searchParams.set('type', params.type)
  
  const query = searchParams.toString()
  const url = `/api/workouts${query ? `?${query}` : ''}`
  
  return frontendCache.fetch<Workout[]>(url, {
    ttl: params?.bypassCache ? 0 : 300000, // 5分钟缓存
  })
}
```

### 后端优化示例

#### 优化前的 handler

```typescript
// server/handlers/workouts.ts - 优化前
export async function handleGetWorkouts(request: Request, env: Env) {
  const url = new URL(request.url)
  const start = url.searchParams.get('start')
  const end = url.searchParams.get('end')
  
  // 直接查询,无缓存
  const result = await env.DB.prepare(
    'SELECT * FROM workouts WHERE date >= ? AND date <= ?'
  ).bind(start, end).all()
  
  return Response.json(result.results)
}
```

#### 优化后的 handler

```typescript
// server/handlers/workouts.ts - 优化后
import { CacheManager, cachedJsonResponse } from '../utils/cache'
import { QueryCache } from '../utils/db-optimizer'

const queryCache = new QueryCache()

export async function handleGetWorkouts(request: Request, env: Env) {
  const url = new URL(request.url)
  const start = url.searchParams.get('start')
  const end = url.searchParams.get('end')
  
  // 1. 尝试从查询缓存获取
  const cacheKey = `workouts:${start}:${end}`
  const cached = queryCache.get(cacheKey, 300000) // 5分钟
  
  if (cached) {
    return cachedJsonResponse(cached, { ttl: 300 })
  }
  
  // 2. 使用索引优化的查询
  const result = await env.DB.prepare(
    'SELECT * FROM workouts WHERE user_id = ? AND date BETWEEN ? AND ? ORDER BY date DESC'
  ).bind('single_user', start, end).all()
  
  // 3. 缓存结果
  queryCache.set(cacheKey, result.results)
  
  // 4. 返回带缓存头的响应
  return cachedJsonResponse(result.results, { 
    ttl: 300,
    tags: ['workouts'] 
  })
}
```

## 🎯 关键优化点总结

### 1. **Cloudflare Workers 特定优化**
- ✅ 使用 Smart Placement 减少延迟
- ✅ 限制 CPU 时间避免超时
- ✅ 利用 Cache API 减少 D1 查询
- ✅ 合理使用 KV(会话) vs D1(数据)

### 2. **数据库优化**
- ✅ 添加复合索引: `(user_id, date)`
- ✅ 使用 BETWEEN 而不是 >= AND <=
- ✅ 查询结果缓存 (内存 + Cache API)
- ✅ 批量操作使用 `db.batch()`

### 3. **前端优化**
- ✅ 路由和组件懒加载
- ✅ 代码分割(vendor chunks)
- ✅ 请求去重和缓存
- ✅ 预加载关键资源
- ✅ 移除生产环境 console

### 4. **网络优化**
- ✅ HTTP 缓存头(Cache-Control)
- ✅ ETag 条件请求
- ✅ 压缩 (Brotli/Gzip 自动)
- ✅ 静态资源 immutable 缓存

### 5. **监控和调试**
- ✅ 响应时间追踪
- ✅ 缓存命中率监控
- ✅ 性能基准测试工具
- ✅ 查询性能分析

## 📊 预期性能提升数据

| 场景 | 优化前 | 优化后 | 说明 |
|------|--------|--------|------|
| 首次访问 | 3-5s | 1-2s | 代码分割 + 压缩 |
| 重复访问 | 2-3s | 0.3-0.5s | 浏览器缓存 |
| API 响应(冷) | 300-500ms | 100-200ms | 查询优化 + 索引 |
| API 响应(热) | 300-500ms | 10-50ms | Cache API |
| 数据库查询 | 15-20次/页面 | 3-5次/页面 | 批量 + 缓存 |
| 包大小 | ~500KB | ~200KB | 分割 + Tree-shaking |

## 🚀 快速应用优化

### 步骤 1: 应用后端优化

```bash
# 1. 添加数据库索引
npm run db:migrate

# 2. 替换入口文件 (可选)
# cp server/index.optimized.ts server/index.ts

# 3. 部署
npm run deploy
```

### 步骤 2: 应用前端优化

```bash
# 1. 安装依赖(如需要)
npm install --save-dev rollup-plugin-visualizer

# 2. 更新 vite.config.ts (见上文)

# 3. 构建
npm run build

# 4. 分析包大小
npx vite-bundle-visualizer
```

### 步骤 3: 测试性能

```bash
# 部署后测试
curl -w "@curl-format.txt" -o /dev/null -s "https://your-app.pages.dev/api/workouts"

# 或在浏览器控制台运行
window.runPerformanceTests()
```

## 📝 注意事项

1. **逐步应用** - 不要一次性应用所有优化,逐个测试效果
2. **监控指标** - 使用 Cloudflare Analytics 监控实际效果
3. **缓存失效** - 写操作后要清除相关缓存
4. **免费限额** - Workers 每天 100k 请求,D1 每天 100k 行读取
5. **备份数据** - 迁移前备份 D1 数据库

## 🔗 相关文档

- [完整优化指南](./CLOUDFLARE_OPTIMIZATION.md)
- [性能测试工具](../src/utils/performance-benchmark.ts)
- [缓存工具](../server/utils/cache.ts)
- [数据库优化](../server/utils/db-optimizer.ts)
