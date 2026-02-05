# 💪 个人健身追踪应用

<div align="center">

基于 Vue 3 + TypeScript + Cloudflare Workers 的现代化个人运动管理应用


[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue)](https://www.typescriptlang.org/)
[![Vue.js](https://img.shields.io/badge/Vue.js-3.5-green)](https://vuejs.org/)

[📚 快速开始](QUICKSTART.md) · [🚀 部署指南](DEPLOYMENT.md) · [🐛 问题反馈](https://github.com/yourusername/my-fitness-app/issues) · [💬 讨论区](https://github.com/yourusername/my-fitness-app/discussions)

</div>

---

## ✨ 功能特性

### 🏋️ 运动记录管理
- **多种运动类型**: 8种系统预设类型（跑步、骑行、游泳、步行、HIIT、力量训练、瑜伽、其他）
- **自定义类型**: 支持添加自定义运动类型，自由选择图标、颜色和分类
- **详细信息**: 记录时长、强度、距离、地点、备注等
- **智能计算**: 基于 MET 值自动计算热量消耗

### 📊 数据统计分析
- **实时统计**: 本周/本月运动次数、总时长、总热量
- **运动类型排行**: 可视化展示每种运动的频次
- **趋势分析**: 查看运动数据变化趋势

### 📅 日历视图
- **月历展示**: 直观查看每天的运动情况
- **农历支持**: 集成中国农历，显示节气和属相
- **计划标记**: 支持查看计划运动和完成情况
- **休息日管理**: 标记休息日，合理安排训练

### 🎯 计划与目标
- **运动计划**: 创建周期性运动计划（每周/每月）
- **智能预测**: 自动预测下次计划运动日期
- **执行率跟踪**: 实时显示计划完成度和执行率
- **阶段总结**: 查看各阶段执行情况

### 🌕 农历标记
- **自定义标记**: 在特定农历日期添加个性化标记
- **节日提醒**: 标记重要节日或特殊日子

### 🔒 其他特性
- **简单认证**: 密码保护的个人数据
- **响应式设计**: 完美支持移动设备
- **暗黑模式**: （计划中）
- **数据导出**: （计划中）

## 🛠️ 技术栈

### 前端
- **框架**: [Vue 3](https://vuejs.org/) + Composition API
- **语言**: [TypeScript](https://www.typescriptlang.org/)
- **状态管理**: [Pinia](https://pinia.vuejs.org/)
- **路由**: [Vue Router](https://router.vuejs.org/)
- **样式**: [Tailwind CSS](https://tailwindcss.com/)
- **构建工具**: [Vite](https://vitejs.dev/)
- **测试**: [Vitest](https://vitest.dev/)

### 后端
- **运行时**: [Cloudflare Workers](https://workers.cloudflare.com/)
- **数据库**: [Cloudflare D1](https://developers.cloudflare.com/d1/) (SQLite)
- **KV 存储**: [Cloudflare KV](https://developers.cloudflare.com/kv/)
- **部署工具**: [Wrangler](https://developers.cloudflare.com/workers/wrangler/)

### 其他
- **农历计算**: [lunar-javascript](https://github.com/6tail/lunar-javascript)
- **工具库**: [@vueuse/core](https://vueuse.org/)

## 📁 项目结构

```
my-fitness-app/
├── src/                          # 前端源码
│   ├── components/               # Vue 组件
│   │   ├── WorkoutForm.vue       # 运动表单
│   │   ├── WorkoutList.vue       # 运动列表
│   │   ├── WorkoutCard.vue       # 运动卡片
│   │   ├── calendar/             # 日历相关组件
│   │   ├── planning/             # 计划管理组件
│   │   ├── workoutType/          # 运动类型管理
│   │   ├── restday/              # 休息日管理
│   │   └── lunar/                # 农历标记管理
│   ├── views/                    # 页面视图
│   │   ├── Dashboard.vue         # 仪表盘
│   │   ├── LoginView.vue         # 登录页
│   │   └── HomeView.vue          # 主页
│   ├── stores/                   # Pinia 状态管理
│   │   ├── auth.ts               # 认证状态
│   │   ├── workouts.ts           # 运动记录状态
│   │   ├── plans.ts              # 计划状态
│   │   ├── workoutTypes.ts       # 运动类型状态
│   │   ├── restdays.ts           # 休息日状态
│   │   ├── lunarMarkers.ts       # 农历标记状态
│   │   └── ui.ts                 # UI 状态
│   ├── services/                 # API 服务层
│   │   ├── api.ts                # API 封装
│   │   └── types.ts              # 类型定义
│   ├── composables/              # 组合式函数
│   │   ├── useCalendar.ts        # 日历逻辑
│   │   ├── useStats.ts           # 统计逻辑
│   │   └── useWorkoutActions.ts  # 运动操作
│   ├── utils/                    # 工具函数
│   │   └── date.ts               # 日期处理
│   ├── router/                   # 路由配置
│   └── assets/                   # 静态资源
├── server/                       # 后端源码
│   ├── index.ts                  # Workers 入口
│   ├── handlers/                 # API 处理器
│   │   ├── auth.ts               # 认证处理
│   │   ├── workouts.ts           # 运动记录处理
│   │   ├── stats.ts              # 统计数据处理
│   │   ├── plans.ts              # 计划处理
│   │   ├── workout-types.ts      # 运动类型处理
│   │   ├── restdays.ts           # 休息日处理
│   │   └── lunar-markers.ts      # 农历标记处理
│   └── db/                       # 数据库
│       ├── schema.sql            # 数据库结构
│       └── migrations/           # 数据库迁移
└── wrangler.jsonc                # Cloudflare Workers 配置
```

## 🚀 快速开始

### 前置要求

- [Node.js](https://nodejs.org/) >= 18
- [npm](https://www.npmjs.com/) >= 9
- [Cloudflare 账号](https://dash.cloudflare.com/sign-up)（用于部署）

### 本地开发

1. **克隆仓库**

```bash
git clone https://github.com/yourusername/my-fitness-app.git
cd my-fitness-app
```

2. **安装依赖**

```bash
npm install
```

3. **配置环境**

编辑 `wrangler.jsonc`，设置管理员密码：

```jsonc
{
  "vars": {
    "ADMIN_PASSWORD": "your-secure-password"
  }
}
```

4. **启动开发服务器**

同时启动前端和后端：

```bash
npm run dev
```

或分别启动：

```bash
npm run dev:vite     # 前端: http://localhost:5173
npm run dev:workers  # 后端: http://localhost:8787
```

5. **访问应用**

打开浏览器访问 [http://localhost:5173](http://localhost:5173)

默认密码: `fitness2024`

### 类型检查

```bash
npm run type-check
```

### 运行测试

```bash
npm run test          # 监视模式
npm run test:run      # 单次运行
npm run test:ui       # UI 界面
npm run test:coverage # 覆盖率报告
```

## ☁️ Cloudflare 部署

> 💡 **新用户建议**: 查看 [快速开始指南](QUICKSTART.md) 获取 5 分钟部署教程

### 快速部署

1. **登录 Cloudflare**

```bash
npx wrangler login
```

2. **创建数据库和 KV 存储**

```bash
# 创建数据库（数据库名称可自定义，如 fitness-db）
npx wrangler d1 create fitness-db

# 创建 KV 存储（名称可自定义，如 SESSIONS）
npx wrangler kv namespace create SESSIONS
```

> 💡 **说明**: 上述名称（如 `fitness-db`、`SESSIONS`）都可以根据喜好自定义，只需确保后续在 `wrangler.jsonc` 中配置的 `binding` 字段与代码一致即可。

3. **配置 wrangler.jsonc**

将步骤2返回的 ID 填入配置文件：

```jsonc
{
  "vars": {
    "ADMIN_PASSWORD": "your-secure-password"  // 改成强密码
  },
  "d1_databases": [
    {
      "binding": "DB",                        // ⚠️ 必须是 "DB"
      "database_id": "your-database-id",      // 填入数据库 ID
      "migrations_dir": "server/db/migrations" // ⚠️ 不要删除此行
    }
  ],
  "kv_namespaces": [
    {
      "binding": "SESSIONS",                  // ⚠️ 必须是 "SESSIONS"
      "id": "your-kv-namespace-id"            // 填入 KV ID
    }
  ]
}
```

> 💡 **提示**: 如果 Wrangler 自动在文件末尾追加了配置，请删除重复部分

4. **初始化数据库**

```bash
npx wrangler d1 migrations apply fitness-db --remote
```

5. **部署**

```bash
npm run deploy
```

🎉 **完成！** 访问显示的 URL，使用你设置的密码登录。

---

**详细部署指南**: 查看 [DEPLOYMENT.md](DEPLOYMENT.md) 了解更多配置选项和故障排查。

## 🔐 安全最佳实践
[[d1_databases]]
binding = "DB"
database_name = "fitness-db"
database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
```

将 `database_id` 复制到 `wrangler.jsonc` 中：

```jsonc
{
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "fitness-db",
      "database_id": "你的数据库ID"  // 替换这里
    }
  ]
}
```

### 步骤 4: 应用数据库迁移

⚠️ **关键步骤！必须执行！**

```bash
# 应用迁移到生产数据库（创建 6 个表 + 8 个预设运动类型）
npx wrangler d1 migrations apply fitness-db --remote
```

> 📝 **已经部署过？** 如果你在 2026-02-05 之前部署，可能需要修复数据库，请查看 [DATABASE_FIX.md](DATABASE_FIX.md)。

### 步骤 5: 创建 KV 命名空间

```bash
# 创建 KV 命名空间
npx wrangler kv namespace create SESSIONS
```

命令会返回 KV ID：

```
✅ Successfully created KV namespace 'SESSIONS'
{ binding = "SESSIONS", id = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" }
```

将 `id` 复制到 `wrangler.jsonc` 中：

```jsonc
{
  "kv_namespaces": [
    {
      "binding": "SESSIONS",
      "id": "你的KV命名空间ID"  // 替换这里
    }
  ]
}
```

### 步骤 6: 设置密码（重要！）

编辑 `wrangler.jsonc`，修改管理员密码：

```jsonc
{
  "vars": {
    "ADMIN_PASSWORD": "your-super-secure-password"  // 务必修改
  }
}
```

⚠️ **安全提示**: 生产环境建议使用 [Secrets](https://developers.cloudflare.com/workers/configuration/secrets/)：

```bash
npx wrangler secret put ADMIN_PASSWORD
# 然后在 wrangler.jsonc 中移除 vars.ADMIN_PASSWORD
```

### 步骤 7: 部署应用

```bash
npm run deploy
```

部署成功后，你会看到应用的 URL：

```
Published my-fitness-app (1.23 sec)
  https://my-fitness-app.your-subdomain.workers.dev
```

### 步骤 8: 访问应用

在浏览器中打开部署的 URL，使用你设置的密码登录。

### 可选: 自定义域名

1. 在 Cloudflare Dashboard 中进入你的 Worker
2. 点击 "Triggers" > "Custom Domains"
3. 添加你的域名（需要先将域名添加到 Cloudflare）

### 数据库管理

查看数据库内容：

```bash
# 打开数据库浏览器
npx wrangler d1 studio fitness-db --remote
```

执行 SQL 查询：

```bash
# 查询运动记录
npx wrangler d1 execute fitness-db --remote --command "SELECT * FROM workouts LIMIT 10"
```

### 更新部署

修改代码后重新部署：

```bash
npm run deploy
```

### 回滚部署

```bash
# 查看部署历史
npx wrangler deployments list

# 回滚到指定版本
npx wrangler rollback [deployment-id]
```

## 📖 API 接口文档

### 认证接口

| 方法 | 路径 | 说明 | 请求体 | 响应 |
|------|------|------|--------|------|
| POST | `/api/auth/login` | 用户登录 | `{ password: string, rememberMe?: boolean }` | `{ token: string, expiresAt: number }` |
| POST | `/api/auth/logout` | 用户登出 | - | `204 No Content` |
| GET | `/api/auth/check` | 检查认证状态 | - | `{ authenticated: boolean }` |

### 运动记录接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/workouts` | 获取运动记录列表 |
| POST | `/api/workouts` | 创建运动记录 |
| GET | `/api/workouts/:id` | 获取单个运动记录 |
| PUT | `/api/workouts/:id` | 更新运动记录 |
| DELETE | `/api/workouts/:id` | 删除运动记录 |

### 统计接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/stats` | 获取统计数据 |

### 运动计划接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/plans` | 获取运动计划列表 |
| POST | `/api/plans` | 创建运动计划 |
| PUT | `/api/plans/:id` | 更新运动计划 |
| DELETE | `/api/plans/:id` | 删除运动计划 |
| GET | `/api/plans/predictions` | 获取计划预测 |
| GET | `/api/plans/compliance` | 获取执行记录 |

### 运动类型接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/workout-types` | 获取所有运动类型 |
| POST | `/api/workout-types` | 创建自定义类型 |
| PUT | `/api/workout-types/:id` | 更新运动类型 |
| DELETE | `/api/workout-types/:id` | 删除自定义类型 |

### 休息日接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/rest-days` | 获取休息日列表 |
| POST | `/api/rest-days` | 添加休息日 |
| DELETE | `/api/rest-days/:id` | 删除休息日 |

### 农历标记接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/lunar-markers` | 获取农历标记列表 |
| POST | `/api/lunar-markers` | 创建农历标记 |
| PUT | `/api/lunar-markers/:id` | 更新农历标记 |
| DELETE | `/api/lunar-markers/:id` | 删除农历标记 |

## 🔧 配置说明

### wrangler.jsonc 配置文件

```jsonc
{
  "name": "my-fitness-app",              // Worker 名称
  "compatibility_date": "2026-01-31",    // 兼容日期
  "main": "server/index.ts",             // 入口文件
  
  // 静态资源配置
  "assets": {
    "not_found_handling": "single-page-application"
  },
  
  // 环境变量
  "vars": {
    "ADMIN_PASSWORD": "your-password"    // 管理员密码（建议用 Secret）
  },
  
  // D1 数据库绑定
  "d1_databases": [
    {
      "binding": "DB",                   // 绑定名称
      "database_name": "fitness-db",     // 数据库名称
      "database_id": "your-db-id"        // 数据库 ID
    }
  ],
  
  // KV 命名空间绑定
  "kv_namespaces": [
    {
      "binding": "SESSIONS",             // 绑定名称
      "id": "your-kv-id"                 // KV 命名空间 ID
    }
  ]
}
```

### 数据库结构

应用使用以下数据表：

- `workouts` - 运动记录
- `workout_types` - 运动类型（支持自定义）
- `workout_plans` - 运动计划
- `compliance_records` - 计划执行记录
- `rest_days` - 休息日
- `lunar_markers` - 农历标记

完整的数据库结构见 [`server/db/schema.sql`](server/db/schema.sql)

## 📝 使用指南

### 添加运动记录

1. 点击右下角 "+" 按钮
2. 选择运动类型（或创建自定义类型）
3. 填写运动信息（时长、强度、距离等）
4. 热量会自动计算
5. 点击保存

### 管理运动类型

1. 点击顶部 🏷️ 图标
2. 查看系统预设类型
3. 点击 "+ 添加自定义类型"
4. 填写名称、选择图标、颜色和分类
5. 保存后即可在添加记录时使用

### 创建运动计划

1. 点击顶部 📋 图标
2. 点击 "+ 新建计划"
3. 选择运动类型和频率（每周/每月）
4. 设置开始日期和结束日期
5. 系统会自动预测下次运动日期

### 查看统计数据

- **概览卡片**: 显示本周/本月的运动次数、总时长、总热量
- **类型排行**: 查看最常做的运动类型
- **日历视图**: 可视化展示每天的运动情况
- **计划执行率**: 跟踪计划完成度

### 农历功能

- 日历自动显示农历日期、节气
- 可在特定农历日期添加自定义标记
- 标记会在日历上以小图标显示

## 🤝 贡献指南

欢迎贡献代码、报告问题或提出建议！

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 📄 开源协议

本项目采用 [MIT License](LICENSE) 开源协议。

## 🙏 致谢

- [Vue.js](https://vuejs.org/) - 渐进式 JavaScript 框架
- [Cloudflare Workers](https://workers.cloudflare.com/) - 边缘计算平台
- [Tailwind CSS](https://tailwindcss.com/) - 实用优先的 CSS 框架
- [lunar-javascript](https://github.com/6tail/lunar-javascript) - 农历计算库

## 📮 联系方式

- 问题反馈: [GitHub Issues](https://github.com/yourusername/my-fitness-app/issues)
- 功能建议: [GitHub Discussions](https://github.com/yourusername/my-fitness-app/discussions)

## 🗺️ 路线图

- [ ] 深色模式
- [ ] 数据导出（CSV/JSON）
- [ ] 多用户支持
- [ ] 图表可视化
- [ ] 移动端 App
- [ ] 社交分享功能
- [ ] AI 运动建议

---

<div align="center">

**如果这个项目对你有帮助，请给个 ⭐️ 支持一下！**

Made with ❤️ by [Your Name](https://github.com/yourusername)

</div>
