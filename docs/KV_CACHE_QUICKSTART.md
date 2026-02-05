# 🎯 KV 缓存快速开始

最简单的 KV 缓存实施方法（5 分钟）

## 方案选择

### 🌟 方案 A: 复用 SESSIONS KV（最简单）

**优点:** 无需任何配置，立即可用

```typescript
// 在 server/index.ts 顶部添加
import { KVCacheManager, createCacheKey } from './utils/kv-cache'

// 在 fetch 函数中创建缓存管理器
const kvCache = new KVCacheManager(env.SESSIONS)

// 示例: 缓存 workouts 列表
if (pathname === '/workouts' && request.method === 'GET') {
  const start = url.searchParams.get('start') || ''
  const end = url.searchParams.get('end') || ''
  const cacheKey = createCacheKey('workouts:list', { start, end })
  
  return kvCache.wrapResponse(
    cacheKey,
    () => handleGetWorkouts(request, env),
    { ttl: 300, prefix: 'api:' } // 缓存 5 分钟
  )
}

// 写操作后清除缓存
if (pathname === '/workouts' && request.method === 'POST') {
  const response = await handleCreateWorkout(request, env)
  await kvCache.deleteByPrefix('api:workouts')
  return response
}
```

### 🏆 方案 B: 使用优化版入口（推荐）

直接替换整个服务器入口文件：

```bash
# 备份当前文件
cp server/index.ts server/index.backup.ts

# 使用 KV 优化版本
cp server/index.kv-optimized.ts server/index.ts

# 部署
npm run build && npm run deploy
```

## 缓存策略

| 接口 | TTL | 原因 |
|------|-----|------|
| `/api/workout-types` | 30分钟 | 很少变化 |
| `/api/workouts` | 5分钟 | 经常变化 |
| `/api/stats` | 10分钟 | 计算密集 |
| `/api/plans` | 5分钟 | 中等频率 |

## 验证缓存

```bash
# 1. 查看 KV 内容
wrangler kv:key list --binding SESSIONS --prefix "cache:api:"

# 2. 测试 API（应该看到 X-Cache: HIT/MISS）
curl -i https://your-app.pages.dev/api/workouts \
  -H "Authorization: Bearer your-token"

# 3. 运行性能测试
.\test-performance.ps1 -ApiUrl "https://your-app.pages.dev" -Token "your-token"
```

## 预期效果

- ✅ API 响应从 300-500ms 降至 10-50ms
- ✅ 减少 70-90% 数据库查询
- ✅ 缓存命中率 > 80%

## 完整文档

详见: [KV 缓存完整指南](./KV_CACHE_GUIDE.md)
