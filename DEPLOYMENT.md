# 📦 部署指南

本文档详细介绍如何将健身追踪应用部署到 Cloudflare Workers。

## 📋 目录

- [前置准备](#前置准备)
- [首次部署](#首次部署)
- [配置详解](#配置详解)
- [数据库管理](#数据库管理)
- [更新部署](#更新部署)
- [故障排查](#故障排查)
- [最佳实践](#最佳实践)

## 🎯 前置准备

### 1. 注册 Cloudflare 账号

访问 [Cloudflare Dashboard](https://dash.cloudflare.com/sign-up) 注册免费账号。

### 2. 安装依赖

确保已安装项目依赖：

```bash
npm install
```

### 3. 登录 Cloudflare

使用 Wrangler CLI 登录：

```bash
npx wrangler login
```

这会打开浏览器窗口，授权 Wrangler 访问你的 Cloudflare 账号。

## 🚀 首次部署

### 步骤 1: 创建 D1 数据库

```bash
npx wrangler d1 create fitness-db
```

> 💡 **说明**: 数据库名称（如 `fitness-db`）可以自定义。创建后请记录返回的 `database_id`，并在 `wrangler.jsonc` 中配置正确的 `binding` 字段。

**输出示例**：
```
✅ Successfully created DB 'fitness-db'!

[[d1_databases]]
binding = "DB"
database_name = "fitness-db"
database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
```

> 💡 **说明**: 创建后会自动提示输入 binding 名称，或可在 `wrangler.jsonc` 中手动配置 `binding` 字段。

**记录 `database_id`**，后续需要用到。

### 步骤 2: 创建 KV 命名空间

```bash
npx wrangler kv namespace create SESSIONS
```

> 💡 KV namespace 的 binding 名称会自动使用命令中的名称（SESSIONS）。

**输出示例**：
```
✅ Successfully created KV namespace binding with id "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
{ binding = "SESSIONS", id = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" }
```

**记录 `id`**，后续需要用到。

> ⚠️ **重要警告**: Wrangler 可能会自动将新配置追加到 `wrangler.jsonc` 文件末尾，导致出现重复的配置块。**请手动填入 ID，并删除自动追加的重复配置**。

### 步骤 3: 配置 wrangler.jsonc

编辑 `wrangler.jsonc`，**只修改** ID 和密码字段：

```jsonc
{
  "name": "my-fitness-app",
  "compatibility_date": "2026-01-31",
  "main": "server/index.ts",
  
  "assets": {
    "not_found_handling": "single-page-application"
  },
  
  "observability": {
    "enabled": true
  },
  
  "vars": {
    "ADMIN_PASSWORD": "your-secure-password"  // 👈 修改这里
  },
  
  "d1_databases": [
    {
      "binding": "DB",                         // ⚠️ 不要修改
      "database_name": "fitness-db",
      "database_id": "你的数据库ID",            // 👈 填入步骤1的 database_id
      "migrations_dir": "server/db/migrations" // ⚠️ 不要删除
    }
  ],
  
  "kv_namespaces": [
    {
      "binding": "SESSIONS",                   // ⚠️ 不要修改
      "id": "你的KV命名空间ID"                  // 👈 填入步骤2的 id
    }
  ]
}
```

⚠️ **重要提示**:
- `binding` 必须保持为 `"DB"` 和 `"SESSIONS"`（代码中硬编码使用这些名称）
- 不要删除 `migrations_dir` 字段（数据库初始化必需）
- 如果文件末尾出现 Wrangler 自动追加的重复配置块，请删除
- 将 `ADMIN_PASSWORD` 修改为强密码

### 步骤 4: 应用数据库迁移

⚠️ **非常重要！必须执行此步骤！**

将数据库结构部署到远程：

```bash
npx wrangler d1 migrations apply fitness-db --remote
```

这会创建 **6 个数据表**：
- ✅ `workouts` - 运动记录
- ✅ `workout_types` - 运动类型（包含 8 个预设类型）
- ✅ `workout_plans` - 运动计划
- ✅ `compliance_records` - 执行记录
- ✅ `rest_days` - 休息日
- ✅ `lunar_markers` - 农历标记

确认后会看到：

```
✅ Successfully applied migration 0001_initial_schema.sql
```

👉 **如果之前已经部署过，数据库可能缺少表**，请查看 [DATABASE_FIX.md](DATABASE_FIX.md) 修复指南。

### 步骤 5: 构建和部署

```bash
npm run deploy
```

部署过程：
1. TypeScript 类型检查
2. 构建前端资源（Vite）
3. 打包 Worker 代码
4. 上传到 Cloudflare

**成功输出**：
```
✨ Built successfully!
✨ Compiled Worker successfully
Total Upload: xx.xx KiB / gzip: xx.xx KiB
Uploaded my-fitness-app (1.23 sec)
Published my-fitness-app (0.45 sec)
  https://my-fitness-app.your-subdomain.workers.dev
```

### 步骤 6: 访问应用

打开浏览器访问部署的 URL，使用配置的密码登录。

## 🔧 配置详解

### 环境变量 (vars)

**开发环境** (在 `wrangler.jsonc` 中配置):
```jsonc
{
  "vars": {
    "ADMIN_PASSWORD": "dev-password"
  }
}
```

**生产环境** (使用 Secrets，更安全):
```bash
# 设置密码为 Secret
npx wrangler secret put ADMIN_PASSWORD
# 输入密码后回车

# 从 wrangler.jsonc 移除 vars.ADMIN_PASSWORD
```

### D1 数据库配置

```jsonc
{
  "d1_databases": [
    {
      "binding": "DB",              // 代码中的绑定名
      "database_name": "fitness-db", // 数据库名称
      "database_id": "..."          // 数据库 ID
    }
  ]
}
```

### KV 命名空间配置

```jsonc
{
  "kv_namespaces": [
    {
      "binding": "SESSIONS",  // 代码中的绑定名
      "id": "..."            // KV 命名空间 ID
    }
  ]
}
```

### 兼容日期

```jsonc
{
  "compatibility_date": "2026-01-31"
}
```

指定 Workers 运行时版本，确保 API 行为一致。

## 💾 数据库管理

### 查看数据库内容

打开可视化数据库浏览器：

```bash
npx wrangler d1 studio fitness-db --remote
```

这会启动一个本地 Web 界面（通常是 http://localhost:8080）。

### 执行 SQL 查询

**查看所有运动记录**:
```bash
npx wrangler d1 execute fitness-db --remote \
  --command "SELECT * FROM workouts ORDER BY date DESC LIMIT 10"
```

**查看数据库统计**:
```bash
npx wrangler d1 execute fitness-db --remote \
  --command "SELECT 
    (SELECT COUNT(*) FROM workouts) as total_workouts,
    (SELECT COUNT(*) FROM workout_types) as total_types,
    (SELECT COUNT(*) FROM workout_plans) as total_plans"
```

**清空某个表** (谨慎操作):
```bash
npx wrangler d1 execute fitness-db --remote \
  --command "DELETE FROM workouts WHERE user_id = 'single_user'"
```

### 备份数据库

```bash
# 导出为 SQL
npx wrangler d1 export fitness-db --remote --output backup.sql

# 恢复数据
npx wrangler d1 execute fitness-db --remote --file backup.sql
```

### 创建新迁移

```bash
# 在 server/db/migrations/ 目录下创建新的 SQL 文件
# 例如: 0002_add_new_feature.sql

# 应用迁移
npx wrangler d1 migrations apply fitness-db --remote
```

## 🔄 更新部署

### 常规更新

修改代码后重新部署：

```bash
npm run deploy
```

### 仅更新前端

```bash
npm run build
npx wrangler deploy
```

### 回滚到之前的版本

```bash
# 查看部署历史
npx wrangler deployments list

# 输出示例：
# Created:     2026-02-05 10:30:00
# ID:          xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
# Version:     1.2.3

# 回滚到指定版本
npx wrangler rollback [deployment-id]
```

### 查看实时日志

```bash
npx wrangler tail
```

在另一个终端访问应用，你会实时看到日志输出。

## 🔍 故障排查

### 问题 1: 数据库连接失败

**症状**: 应用返回 500 错误，日志显示 "DB is not defined"

**解决方案**:
1. 检查 `wrangler.jsonc` 中的 `database_id` 是否正确
2. 确认已应用数据库迁移
3. 重新部署

```bash
npx wrangler d1 migrations apply fitness-db --remote
npm run deploy
```

### 问题 2: 登录失败

**症状**: 输入密码后提示 "密码错误"

**解决方案**:
1. 检查 `wrangler.jsonc` 中的 `ADMIN_PASSWORD`
2. 如果使用了 Secret，重新设置：
   ```bash
   npx wrangler secret put ADMIN_PASSWORD
   ```
3. 重新部署

### 问题 3: 静态资源 404

**症状**: 页面空白，Console 显示 404 错误

**解决方案**:
1. 确认 `wrangler.jsonc` 中配置了 `assets`
2. 确认已运行 `npm run build`
3. 检查 `dist` 目录是否生成

### 问题 4: 部署失败

**症状**: `npm run deploy` 报错

**常见原因**:
- TypeScript 类型错误 → 运行 `npm run type-check`
- 网络问题 → 检查网络连接
- 权限不足 → 重新运行 `npx wrangler login`

### 查看详细日志

```bash
# 部署时显示详细日志
npx wrangler deploy --verbose

# 查看实时日志
npx wrangler tail --format pretty
```

## ✅ 最佳实践

### 1. 安全性

**使用 Secrets 存储敏感信息**:
```bash
npx wrangler secret put ADMIN_PASSWORD
```

**设置强密码**:
- 至少 12 个字符
- 包含大小写字母、数字、特殊字符
- 不使用常见词汇

### 2. 版本控制

**不要提交敏感配置**:

创建 `.gitignore`:
```gitignore
# Wrangler 本地配置
.dev.vars
.wrangler/

# 环境变量
.env
.env.local

# 不要提交 database_id 和 kv id
# 可以创建 wrangler.example.jsonc 作为模板
```

**创建配置模板** (`wrangler.example.jsonc`):
```jsonc
{
  "name": "my-fitness-app",
  "vars": {
    "ADMIN_PASSWORD": "please-change-me"
  },
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "fitness-db",
      "database_id": "your-database-id-here"
    }
  ],
  "kv_namespaces": [
    {
      "binding": "SESSIONS",
      "id": "your-kv-namespace-id-here"
    }
  ]
}
```

### 3. 监控

**启用 Observability**:
```jsonc
{
  "observability": {
    "enabled": true
  }
}
```

在 Cloudflare Dashboard 查看：
- 请求数量
- 错误率
- 响应时间
- CPU 使用率

### 4. 性能优化

**使用 Caching**:
- Workers 自动缓存静态资源
- API 响应可设置 `Cache-Control` 头

**优化数据库查询**:
- 添加适当的索引
- 限制返回数据量
- 使用分页

### 5. 备份

**定期备份数据库**:
```bash
# 创建自动化脚本
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
npx wrangler d1 export fitness-db --remote --output "backups/backup_$DATE.sql"
```

### 6. 自定义域名

1. 在 Cloudflare 添加你的域名
2. 在 Worker 设置中添加自定义域名：
   ```bash
   npx wrangler domains add your-domain.com
   ```
3. 或在 Dashboard 中配置

### 7. 多环境部署

**开发环境**:
```bash
npx wrangler dev --local
```

**预发布环境**:
```jsonc
// wrangler.staging.jsonc
{
  "name": "my-fitness-app-staging",
  // ... 其他配置
}
```

```bash
npx wrangler deploy --config wrangler.staging.jsonc
```

**生产环境**:
```bash
npm run deploy  # 使用 wrangler.jsonc
```

## 📚 相关资源

- [Cloudflare Workers 文档](https://developers.cloudflare.com/workers/)
- [D1 数据库文档](https://developers.cloudflare.com/d1/)
- [KV 存储文档](https://developers.cloudflare.com/kv/)
- [Wrangler CLI 文档](https://developers.cloudflare.com/workers/wrangler/)

## 🆘 获取帮助

- [GitHub Issues](https://github.com/EmptyEmeraldTablet/my-fitness-app-public/issues)
- [Cloudflare Community](https://community.cloudflare.com/)
- [Cloudflare Discord](https://discord.gg/cloudflaredev)

---

如有问题，欢迎提交 Issue 或 PR！
