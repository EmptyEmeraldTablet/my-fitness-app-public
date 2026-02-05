# 使用 KV 进行缓存 - 实施指南

## 📖 概述

Cloudflare KV 是一个全球分布式键值存储，非常适合用于缓存。相比 Cache API，KV 有以下优势：

### KV vs Cache API

| 特性 | KV | Cache API |
|------|-----|-----------|
| **TTL 控制** | ✅ 精确到秒 | ⚠️ 依赖 Cache-Control |
| **全局分布** | ✅ 自动复制到全球 | ⚠️ 区域性 |
| **灵活性** | ✅ 键值存储，任意数据 | ⚠️ 只缓存 HTTP 响应 |
| **批量操作** | ✅ 支持列表和批量删除 | ❌ 不支持 |
| **成本** | 💰 读取计费 | ✅ 免费 |
| **性能** | 🚀 极快(边缘) | 🚀 极快(边缘) |

## 🚀 快速开始

### 方案 1: 复用现有的 SESSIONS KV (推荐)

您项目中已有 `SESSIONS` KV，可以直接用于缓存：

```typescript
// 在 server/index.ts 中
import { KVCacheManager } from './utils/kv-cache'

const kvCache = new KVCacheManager(env.SESSIONS)
```

**优点:**
- ✅ 无需额外配置
- ✅ 立即可用
- ✅ 共享相同的限额

**注意:**
- 使用不同的前缀(`cache:`)区分会话和缓存数据
- 定期清理避免占用过多空间

### 方案 2: 创建专用的 CACHE KV (生产推荐)

创建独立的 KV namespace 用于缓存：

#### 步骤 1: 创建 KV namespace

```bash
# 生产环境
wrangler kv:namespace create CACHE

# 输出示例:
# [[kv_namespaces]]
# binding = "CACHE"
# id = "your-kv-id-here"
```

#### 步骤 2: 更新 wrangler.jsonc

```jsonc
{
  "kv_namespaces": [
    {
      "binding": "SESSIONS",
      "id": "021c3a25b0644bfe8029e529efe8ba73",
      "remote": true
    },
    {
      "binding": "CACHE",  // 👈 新增缓存 KV
      "id": "your-kv-id-here",
      "remote": true
    }
  ]
}
```

#### 步骤 3: 使用专用 KV

```typescript
// 在 server/index.ts 中
import { KVCacheManager } from './utils/kv-cache'

// 优先使用 CACHE KV，如果不存在则使用 SESSIONS
const kvCache = new KVCacheManager(env.CACHE || env.SESSIONS)
```

## 💻 实施步骤

### 步骤 1: 替换服务器入口文件

我已经创建了优化版本，使用 KV 缓存：

```bash
# 备份当前文件
cp server/index.ts server/index.backup.ts

# 使用 KV 优化版本
cp server/index.kv-optimized.ts server/index.ts
```

或者手动集成（见下文"手动集成"部分）。

### 步骤 2: 部署

```bash
npm run build
npm run deploy
```

### 步骤 3: 验证缓存工作

```bash
# 查看 KV 内容
wrangler kv:key list --binding SESSIONS --preview false

# 测试 API 响应头
curl -i https://your-app.pages.dev/api/workouts \
  -H "Authorization: Bearer your-token"

# 应该看到:
# X-Cache: HIT 或 MISS
# X-Cache-Source: KV
```

## 📝 使用示例

### 基础使用

```typescript
import { KVCacheManager, createCacheKey } from './utils/kv-cache'

const kvCache = new KVCacheManager(env.SESSIONS)

// 1. 简单缓存数据
await kvCache.set('user:123', userData, { ttl: 300 }) // 5分钟
const user = await kvCache.get('user:123')

// 2. 包装函数自动缓存
const workouts = await kvCache.wrap(
  'workouts:list',
  async () => {
    // 这个函数只在缓存未命中时执行
    const result = await env.DB.prepare('SELECT * FROM workouts').all()
    return result.results
  },
  { ttl: 300, prefix: 'api:', tags: ['workouts'] }
)

// 3. 包装 HTTP 响应
return kvCache.wrapResponse(
  'workouts:list',
  () => handleGetWorkouts(request, env),
  { ttl: 300, tags: ['workouts'] }
)

// 4. 创建复杂的缓存键
const cacheKey = createCacheKey('workouts', { 
  start: '2026-01-01', 
  end: '2026-02-05',
  type: 'running'
})
// 结果: "workouts?end=2026-02-05&start=2026-01-01&type=running"
```

### 缓存失效

```typescript
// 1. 删除单个缓存
await kvCache.delete('workout:123', 'api:')

// 2. 删除前缀匹配的所有缓存
await kvCache.deleteByPrefix('api:workouts') // 删除所有 workouts 相关缓存

// 3. 通过标签失效(较慢)
await kvCache.invalidateByTags(['workouts', 'stats'])

// 4. 清空所有缓存(谨慎!)
await kvCache.clearAll('api:')
```

### 写操作后清除缓存

```typescript
// 创建 workout 后
const response = await handleCreateWorkout(request, env)

// 清除相关缓存
await Promise.all([
  kvCache.deleteByPrefix('api:workouts'),  // 清除列表缓存
  kvCache.deleteByPrefix('api:stats'),     // 清除统计缓存
])

return response
```

## 🎯 缓存策略建议

### 不同数据的 TTL 设置

```typescript
// 1. 很少变化的数据 - 30分钟
kvCache.wrap('workout-types', handler, { 
  ttl: 1800,
  prefix: 'api:',
  tags: ['workout-types'] 
})

// 2. 经常变化的数据 - 5分钟
kvCache.wrap('workouts:list', handler, { 
  ttl: 300,
  prefix: 'api:',
  tags: ['workouts'] 
})

// 3. 计算密集的数据 - 10分钟
kvCache.wrap('stats', handler, { 
  ttl: 600,
  prefix: 'api:',
  tags: ['stats', 'workouts'] 
})

// 4. 实时数据 - 30秒
kvCache.wrap('auth:check', handler, { 
  ttl: 30,
  prefix: 'api:' 
})
```

### 命名空间策略

使用前缀隔离不同类型的数据：

```typescript
// API 缓存
{ prefix: 'api:' }        // api:workouts:list

// 用户数据
{ prefix: 'user:' }       // user:123:profile

// 临时数据
{ prefix: 'temp:' }       // temp:session:abc

// 计算结果
{ prefix: 'computed:' }   // computed:stats:2026-01
```

## 📊 性能监控

### 查看缓存统计

```typescript
// 在代码中
const stats = await kvCache.getStats('api:')
console.log(`Cache size: ${stats.totalKeys} keys`)

// 使用 wrangler CLI
wrangler kv:key list --binding SESSIONS --prefix "cache:api:"
```

### 监控缓存命中率

响应头会显示缓存状态：

```
X-Cache: HIT          # 缓存命中
X-Cache: MISS         # 缓存未命中
X-Cache-Source: KV    # 缓存来源
```

## ⚠️ 注意事项

### KV 限制 (免费版)

- ✅ 100,000 次读取/天
- ✅ 1,000 次写入/天
- ✅ 1,000 次删除/天
- ✅ 1 GB 存储空间
- ⚠️ 键名最大 512 字节
- ⚠️ 值最大 25 MB

### 最佳实践

1. **合理设置 TTL**
   ```typescript
   // ❌ 不好 - TTL 太长，数据可能过期
   { ttl: 86400 } // 1天
   
   // ✅ 好 - 根据数据特性设置
   { ttl: 300 }   // 5分钟，适合经常变化的数据
   ```

2. **使用前缀管理**
   ```typescript
   // ❌ 不好 - 难以批量清除
   kvCache.set('workout1', data)
   kvCache.set('workout2', data)
   
   // ✅ 好 - 可以批量清除
   kvCache.set('workout:1', data, { prefix: 'api:' })
   kvCache.set('workout:2', data, { prefix: 'api:' })
   await kvCache.deleteByPrefix('api:workout')
   ```

3. **异步缓存写入**
   ```typescript
   // ✅ 好 - 不阻塞响应
   void kvCache.set(key, data, options)
   
   // 或使用 wrap 方法，自动异步
   await kvCache.wrap(key, handler, options)
   ```

4. **监控用量**
   ```typescript
   // 定期检查缓存大小
   const stats = await kvCache.getStats()
   if (stats.totalKeys > 1000) {
     // 考虑清理旧数据
     await kvCache.clearAll('api:')
   }
   ```

## 🔄 从 Cache API 迁移到 KV

如果你之前用的是 Cache API，迁移很简单：

```typescript
// 之前 - Cache API
import { CacheManager } from './utils/cache'
const cache = new CacheManager()
await cache.wrap(request, handler, options)

// 现在 - KV Cache
import { KVCacheManager } from './utils/kv-cache'
const kvCache = new KVCacheManager(env.SESSIONS)
await kvCache.wrapResponse(cacheKey, handler, options)
```

主要区别：
- KV 需要字符串 key，不是 Request 对象
- KV 支持更灵活的 TTL 控制
- KV 支持前缀和标签管理

## 🧪 测试 KV 缓存

### 测试缓存功能

```typescript
// 测试脚本
async function testKVCache() {
  const kvCache = new KVCacheManager(env.SESSIONS)
  
  // 1. 写入缓存
  await kvCache.set('test:key', { data: 'value' }, { ttl: 60 })
  
  // 2. 读取缓存
  const cached = await kvCache.get('test:key')
  console.assert(cached !== null, 'Cache should hit')
  
  // 3. 等待过期
  await new Promise(r => setTimeout(r, 61000))
  const expired = await kvCache.get('test:key')
  console.assert(expired === null, 'Cache should expire')
  
  console.log('✅ KV cache tests passed')
}
```

### 性能对比测试

```bash
# 运行性能测试
.\test-performance.ps1 -ApiUrl "https://your-app.pages.dev" -Token "your-token"

# 第一次请求应该显示 X-Cache: MISS
# 第二次请求应该显示 X-Cache: HIT，且响应时间明显减少
```

## 📚 相关资源

- [KV 缓存工具](../server/utils/kv-cache.ts)
- [优化后的服务器入口](../server/index.kv-optimized.ts)
- [Cloudflare KV 文档](https://developers.cloudflare.com/kv/)
- [性能测试脚本](../test-performance.ps1)

## 🆘 故障排查

### 问题: 缓存未生效

**检查:**
```bash
# 1. 确认 KV binding 正确
wrangler kv:key list --binding SESSIONS

# 2. 查看日志
wrangler tail

# 3. 检查响应头
curl -i https://your-app.pages.dev/api/workouts \
  -H "Authorization: Bearer token"
```

### 问题: KV 写入失败

**可能原因:**
- 超过写入限额 (1,000/天 免费版)
- 键名或值太大
- 网络问题

**解决:**
```typescript
// 添加错误处理
try {
  await kvCache.set(key, data, options)
} catch (error) {
  console.error('KV write failed:', error)
  // 继续执行，不影响主流程
}
```

### 问题: 缓存过期不及时

**原因:** KV 过期不是精确的，可能有延迟

**解决:**
- 设置更短的 TTL
- 或在写操作时主动删除缓存

---

**更新日期:** 2026-02-05  
**适用版本:** Cloudflare Workers + KV  
**推荐方案:** 方案1(复用 SESSIONS) 或 方案2(专用 CACHE KV)
