# 🚀 Cloudflare Workers 优化 - 快速实施指南

> 本指南提供最简化的步骤,让您在 10 分钟内完成核心优化

## ⚡ 快速开始(10分钟)

### 步骤 1: 添加数据库索引 (2分钟)

```bash
# 运行迁移添加索引
npm run db:migrate
```

这将添加关键索引,提升查询性能 **50-70%**。

### 步骤 2: 更新 wrangler 配置 (1分钟)

编辑 `wrangler.jsonc`,添加 Smart Placement:

```jsonc
{
  "name": "my-fitness-app",
  "placement": {
    "mode": "smart"  // 👈 添加这个
  }
}
```

这将自动选择最近的数据中心,减少 **30-50% 延迟**。

### 步骤 3: 启用缓存 (5分钟)

**选择缓存方案:**

#### 🌟 方案 A: KV 缓存（推荐）

**优点:** 更灵活、全局分布、精确 TTL 控制

```bash
# 直接使用优化版服务器
cp server/index.kv-optimized.ts server/index.ts
```

这将自动启用 KV 缓存（使用现有的 SESSIONS KV）。

详见: [KV 缓存快速开始](./KV_CACHE_QUICKSTART.md)

#### 方案 B: 前端缓存

**优点:** 前端控制、减少请求

#### 3.1 更新 `src/services/api.ts`:

在文件顶部添加:

```typescript
import { frontendCache } from '@/utils/request-optimizer'
```

修改 `request` 方法:

```typescript
private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  // GET 请求使用缓存
  if (!options?.method || options.method === 'GET') {
    return frontendCache.fetch<T>(`${this.baseUrl}${endpoint}`, {
      ...options,
      ttl: 300000, // 5分钟
      headers: {
        ...this.getAuthHeaders(),
        ...options?.headers,
      },
    })
  }
  
  // 原有逻辑(POST/PUT/DELETE)
  const response = await fetch(`${this.baseUrl}${endpoint}`, {
    ...options,
    headers: {
      ...this.getAuthHeaders(),
      ...options?.headers,
    },
  })
  
  if (!response.ok) {
    throw new Error(`API Error: ${response.status}`)
  }
  
  return response.json()
}
```

#### 3.2 写操作后清除缓存:

```typescript
async createWorkout(workout: CreateWorkoutDto): Promise<Workout> {
  const result = await this.request<Workout>('/workouts', {
    method: 'POST',
    body: JSON.stringify(workout),
  })
  
  // 清除相关缓存
  frontendCache.clearCache('workouts')
  frontendCache.clearCache('stats')
  
  return result
}
```

对 `updateWorkout` 和 `deleteWorkout` 做同样处理。

### 步骤 4: 部署 (2分钟)

```bash
npm run build
npm run deploy
```

## ✅ 验证优化效果

### 方法 1: 使用测试脚本

```bash
# Windows PowerShell
.\test-performance.ps1 -ApiUrl "https://your-app.pages.dev" -Token "your-token"

# Linux/Mac
./test-performance.sh https://your-app.pages.dev your-token
```

### 方法 2:浏览器开发工具

1. 打开浏览器开发工具 (F12)
2. 切换到 Network 面板
3. 刷新页面
4. 查看响应头:
   - `X-Cache: HIT` = 缓存命中 ✅
   - `Cache-Control` = 缓存策略
5. 再次刷新,查看响应时间是否明显减少

### 方法 3: Cloudflare Analytics

1. 登录 Cloudflare Dashboard
2. 进入 Workers & Pages
3. 选择您的应用
4. 查看 Analytics 标签
5. 关注:
   - Request duration (应降低)
   - Cache hit rate (应提升)
   - Error rate (应保持低)

## 📊 预期结果

完成基础优化后,您应该看到:

| 指标 | 优化前 | 优化后(前端缓存) | 优化后(KV缓存) | 改善 |
|------|--------|-----------------|---------------|------|
| API 响应(首次) | 300-500ms | 100-200ms | 100-200ms | 50-60% |
| API 响应(缓存) | 300-500ms | 10-50ms | 10-50ms | 90% |
| 页面加载 | 2-3s | 0.5-1s | 0.5-1s | 70% |
| 缓存管理 | ❌ | ⚠️ 浏览器端 | ✅ 服务器端 | - |

## 🎯 进阶优化(可选)

如果您想要更深度的优化,可以继续:

### 1. 后端 Cache API (提升 80%)

将 `server/index.ts` 替换为优化版本:

```bash
cp server/index.optimized.ts server/index.ts
```

### 2. Vite 构建优化 (减少 50% 包大小)

更新 `vite.config.ts`:

```typescript
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vue-vendor': ['vue', 'vue-router', 'pinia'],
          'lunar': ['lunar-javascript'],
        },
      },
    },
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // 移除 console
      },
    },
  },
})
```

### 3. 路由懒加载 (减少首屏加载)

更新 `src/router/index.ts`:

```typescript
const routes = [
  {
    path: '/',
    component: () => import('@/views/HomeView.vue'),
  },
  {
    path: '/dashboard',
    component: () => import('@/views/Dashboard.vue'),
  },
]
```

## 🐛 常见问题

### Q: 缓存后数据不更新?

A: 写操作后调用 `frontendCache.clearCache()`:

```typescript
// 创建、更新、删除后
frontendCache.clearCache('workouts')
```

### Q: 索引迁移失败?

A: 检查迁移文件路径是否正确:

```bash
# 查看迁移状态
npm run db:studio
```

### Q: 性能没有明显提升?

A: 检查以下几点:
1. 确认迁移已运行(`npm run db:migrate`)
2. 确认已重新部署(`npm run deploy`)
3. 清除浏览器缓存后测试
4. 检查 Network 面板的 `X-Cache` 头

### Q: Workers 超时?

A: 检查单个请求的 CPU 时间,可以在 `wrangler.jsonc` 中设置:

```jsonc
{
  "limits": {
    "cpu_ms": 50
  }
}
```

## 📚 完整文档

- 📖 [完整优化指南](./CLOUDFLARE_OPTIMIZATION.md)
- 🔄 [优化前后对比](./OPTIMIZATION_COMPARISON.md)
- 🧪 [性能测试工具](../src/utils/performance-benchmark.ts)
- 🗄️ [数据库优化](../server/utils/db-optimizer.ts)
- 💾 [缓存工具](../server/utils/cache.ts)

## 💡 最佳实践

1. **逐步优化** - 一次实施一个优化,测试效果
2. **监控指标** - 使用 Cloudflare Analytics 持续监控
3. **定期审查** - 每月查看慢查询和缓存命中率
4. **保持简单** - 不要过度优化,关注 80/20 原则
5. **备份数据** - 重大改动前备份 D1 数据库

## 🆘 需要帮助?

- 查看 [完整文档](./CLOUDFLARE_OPTIMIZATION.md)
- 运行性能测试: `.\test-performance.ps1`
- 查看 Cloudflare Logs: `wrangler tail`

---

**预计完成时间:** 10 分钟  
**预期性能提升:** 50-70%  
**难度:** ⭐⭐☆☆☆
