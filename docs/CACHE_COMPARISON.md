# 缓存方案对比：KV vs Cache API vs 前端缓存

## 📊 三种缓存方案对比

| 特性 | KV 缓存 | Cache API | 前端缓存 |
|------|---------|-----------|----------|
| **位置** | Cloudflare 边缘 | Cloudflare 边缘 | 用户浏览器 |
| **TTL 控制** | ✅ 精确到秒 | ⚠️ 依赖 Cache-Control | ✅ 灵活控制 |
| **全局分布** | ✅ 自动复制 | ⚠️ 区域性 | ❌ 单用户 |
| **批量失效** | ✅ 前缀/标签 | ❌ 不支持 | ✅ 模式匹配 |
| **缓存类型** | ✅ 任意数据 | ⚠️ HTTP 响应 | ✅ 任意数据 |
| **成本** | 💰 有限额 | ✅ 免费 | ✅ 免费 |
| **跨用户共享** | ✅ 是 | ✅ 是 | ❌ 否 |
| **离线支持** | ❌ 否 | ❌ 否 | ✅ 可以 |
| **实施难度** | ⭐⭐ | ⭐⭐⭐ | ⭐ |

## 🎯 推荐使用场景

### 🌟 KV 缓存 - 最推荐

**适用场景:**
- ✅ 服务器端缓存，跨用户共享
- ✅ 需要精确 TTL 控制
- ✅ 需要批量失效管理
- ✅ 全局数据分发
- ✅ 缓存数据库查询结果

**不适用:**
- ❌ 超高频率写入（限额限制）
- ❌ 大量小数据（建议合并）

**示例:**
```typescript
import { KVCacheManager } from './utils/kv-cache'

const kvCache = new KVCacheManager(env.SESSIONS)

// 缓存 API 响应
return kvCache.wrapResponse(
  'workouts:list',
  () => handleGetWorkouts(request, env),
  { ttl: 300, prefix: 'api:', tags: ['workouts'] }
)
```

### Cache API

**适用场景:**
- ✅ 静态资源缓存
- ✅ 完整 HTTP 响应缓存
- ✅ 不需要批量失效
- ✅ 免费额度用完

**不适用:**
- ❌ 需要精确 TTL
- ❌ 需要批量管理
- ❌ 复杂的缓存逻辑

**示例:**
```typescript
import { CacheManager } from './utils/cache'

const cache = new CacheManager()

return cache.wrap(
  request,
  () => handleGetWorkouts(request, env),
  { ttl: 300 }
)
```

### 前端缓存

**适用场景:**
- ✅ 用户特定数据
- ✅ 减少网络请求
- ✅ 离线支持
- ✅ 快速响应

**不适用:**
- ❌ 跨用户共享数据
- ❌ 服务器端缓存控制

**示例:**
```typescript
import { frontendCache } from '@/utils/request-optimizer'

const workouts = await frontendCache.fetch<Workout[]>(
  '/api/workouts',
  { ttl: 300000 } // 5分钟
)
```

## 💡 组合使用策略

**最佳实践:** 三层缓存架构

```
用户请求
    ↓
[1] 前端缓存 (浏览器) → 命中? → 返回
    ↓ 未命中
[2] KV 缓存 (边缘) → 命中? → 返回
    ↓ 未命中
[3] 数据库查询 → 返回并缓存
```

### 实施示例

#### 后端 (server/index.ts)

```typescript
// 使用 KV 缓存
import { KVCacheManager } from './utils/kv-cache'

const kvCache = new KVCacheManager(env.SESSIONS)

// GET /api/workouts
if (pathname === '/workouts' && request.method === 'GET') {
  const cacheKey = createCacheKey('workouts:list', params)
  
  return kvCache.wrapResponse(
    cacheKey,
    () => handleGetWorkouts(request, env),
    { 
      ttl: 300,        // 5分钟服务器缓存
      prefix: 'api:',
      tags: ['workouts']
    }
  )
}

// POST /api/workouts - 清除缓存
if (pathname === '/workouts' && request.method === 'POST') {
  const response = await handleCreateWorkout(request, env)
  
  // 清除 KV 缓存
  await kvCache.deleteByPrefix('api:workouts')
  
  return response
}
```

#### 前端 (src/services/api.ts)

```typescript
import { frontendCache } from '@/utils/request-optimizer'

class ApiService {
  async getWorkouts(params?: WorkoutParams): Promise<Workout[]> {
    const query = new URLSearchParams(params).toString()
    const url = `/api/workouts${query ? `?${query}` : ''}`
    
    // 前端缓存 5 分钟
    return frontendCache.fetch<Workout[]>(url, {
      ttl: 300000,
    })
  }

  async createWorkout(workout: CreateWorkoutDto): Promise<Workout> {
    const result = await fetch('/api/workouts', {
      method: 'POST',
      body: JSON.stringify(workout),
    }).then(r => r.json())
    
    // 清除前端缓存
    frontendCache.clearCache('workouts')
    
    return result
  }
}
```

## 📈 性能对比数据

### 测试场景: 获取 workouts 列表

| 缓存层次 | 响应时间 | 数据新鲜度 | 服务器负载 |
|---------|---------|-----------|-----------|
| 无缓存 | 300-500ms | 实时 | 100% |
| 仅前端缓存 | 10-50ms | 5分钟内 | 初次 100% |
| 仅 KV 缓存 | 50-100ms | 5分钟内 | 10-20% |
| 前端 + KV | **5-30ms** | 5分钟内 | **5-10%** |

### 缓存命中率

```
前端缓存: 70-80% (同一用户重复访问)
KV 缓存: 80-90% (所有用户共享)
组合: 95%+ (最优)
```

## 🎯 推荐方案

### 小型项目 (< 1000 用户/天)

```
✅ 前端缓存 + KV 缓存
❌ 不需要 Cache API
```

### 中型项目 (1000-10000 用户/天)

```
✅ KV 缓存 (主要)
✅ 前端缓存 (辅助)
⚠️ 监控 KV 使用量
```

### 大型项目 (> 10000 用户/天)

```
✅ KV 缓存 (主要)
✅ Cache API (补充)
✅ 前端缓存 (辅助)
💰 考虑升级 Cloudflare 计划
```

## 💻 快速实施

### 方案 1: 仅 KV 缓存（推荐新手）

```bash
# 1. 使用优化版服务器
cp server/index.kv-optimized.ts server/index.ts

# 2. 部署
npm run deploy
```

### 方案 2: KV + 前端缓存（推荐进阶）

```bash
# 1. 后端使用 KV
cp server/index.kv-optimized.ts server/index.ts

# 2. 前端集成缓存工具（修改 src/services/api.ts）
# 参考上文"组合使用策略"部分

# 3. 部署
npm run build && npm run deploy
```

### 方案 3: 三层缓存（推荐生产）

```bash
# 1. 实施 KV 缓存（后端）
# 2. 实施前端缓存（前端）
# 3. 静态资源使用 Cache API
# 4. 监控和调优
```

## 🔧 故障排查

### KV 缓存不工作?

```bash
# 检查 KV 内容
wrangler kv:key list --binding SESSIONS --prefix "cache:api:"

# 查看日志
wrangler tail

# 测试单个键
wrangler kv:key get "cache:api:workouts:list" --binding SESSIONS
```

### 前端缓存不工作?

```javascript
// 浏览器控制台
localStorage.clear()  // 清除缓存
location.reload()     // 重新加载

// 查看缓存内容（添加到代码中）
console.log(frontendCache)
```

### 缓存过期不及时?

**KV 缓存:** TTL 不是精确的，可能有几秒延迟
**前端缓存:** 刷新页面会清除

**解决:** 写操作时主动删除相关缓存

## 📚 相关文档

- [KV 缓存完整指南](./KV_CACHE_GUIDE.md)
- [KV 缓存快速开始](./KV_CACHE_QUICKSTART.md)
- [完整优化方案](./CLOUDFLARE_OPTIMIZATION.md)
- [性能基准测试](../src/utils/performance-benchmark.ts)

---

**推荐:** 对于大多数项目，**KV 缓存**是最佳选择，配合前端缓存效果更好。
