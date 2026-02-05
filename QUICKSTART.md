# ⚡ 快速开始指南

5 分钟部署你的个人健身追踪应用！

## 📋 前置要求

- ✅ 安装 [Node.js](https://nodejs.org/) (>= 18)
- ✅ 注册 [Cloudflare 账号](https://dash.cloudflare.com/sign-up)（免费）
- ✅ 准备一个 [GitHub 账号](https://github.com)（可选，用于自动部署）

## 🚀 5 分钟部署

### 方式一：命令行部署（推荐）

#### 1️⃣ 克隆并安装（1分钟）

```bash
# 克隆仓库
git clone https://github.com/EmptyEmeraldTablet/my-fitness-app-public.git
cd my-fitness-app-public

# 安装依赖
npm install
```

#### 2️⃣ 登录 Cloudflare（30秒）

```bash
npx wrangler login
```

浏览器会打开授权页面，点击"允许"。

#### 3️⃣ 创建数据库和存储（1分钟）

```bash
# 创建数据库（名称可自定义，如 fitness-db）
npx wrangler d1 create fitness-db

# 创建 KV 存储（名称可自定义，如 SESSIONS）
npx wrangler kv namespace create SESSIONS
```

> 💡 **说明**: 上述名称都可以根据喜好自定义（如数据库命名为 `my-db`，KV 命名为 `MY_CACHE`），关键是后续在 `wrangler.jsonc` 中配置的 `binding` 字段要与代码中使用的名称一致。

**记录返回的 ID！** （类似 `a1b2c3d4-xxxx-xxxx-xxxx-xxxxxxxxxxxx`）

> ⚠️ **重要警告**：Wrangler 可能会自动将新配置追加到 `wrangler.jsonc` 文件末尾，导致出现重复的 `d1_databases` 或 `kv_namespaces` 配置块。
>
> 正确做法：
> 1. **只复制返回的 ID**
> 2. **手动填入现有配置中的对应位置**
> 3. **删除自动追加的重复配置块**
> 4. **确保 `binding` 字段正确**（如 D1 数据库用 `DB`，KV 用 `SESSIONS`）
>
> 💡 **为什么这么重要？** 代码中使用 `env.DB` 和 `env.SESSIONS` 访问资源。如果 binding 名称不匹配，会导致登录失败、数据库无法访问等问题。

#### 4️⃣ 配置项目（1分钟）

编辑 `wrangler.jsonc`，**只修改** ID 和密码，保持其他配置不变：

```jsonc
{
  "vars": {
    "ADMIN_PASSWORD": "改成你的强密码"  // 👈 重要！
  },
  "d1_databases": [
    {
      "binding": "DB",                    // ⚠️ 必须保持为 "DB"
      "database_name": "fitness-db",
      "database_id": "粘贴数据库ID",       // 👈 只改这里
      "migrations_dir": "server/db/migrations"  // ⚠️ 不要删除此行！
    }
  ],
  "kv_namespaces": [
    {
      "binding": "SESSIONS",              // ⚠️ 必须保持为 "SESSIONS"
      "id": "粘贴KV命名空间ID"             // 👈 只改这里
    }
  ]
}
```

> 💡 **为什么 binding 名称很重要？** 代码中使用 `env.DB` 和 `env.SESSIONS` 访问数据库和存储。如果 binding 名称不匹配（如使用 `SESSIONS_xxx`），登录等功能会报错。

#### 5️⃣ 初始化数据库（30秒）

⚠️ **关键步骤！不可跳过！**

```bash
npx wrangler d1 migrations apply fitness-db --remote
```

这会创建 **6 个数据表** 和 **8 个预设运动类型**。

#### 6️⃣ 部署！（1分钟）

```bash
npm run deploy
```

🎉 **完成！** 访问显示的 URL，使用你设置的密码登录。

---

### 方式二：GitHub Actions 自动部署

#### 1️⃣ Fork 仓库

点击 GitHub 页面右上角的 "Fork" 按钮。

#### 2️⃣ 配置 Secrets

按照 [CI-CD.md](.github/CI-CD.md) 配置：
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

#### 3️⃣ 创建资源

在本地运行：

```bash
npx wrangler d1 create fitness-db
npx wrangler kv namespace create SESSIONS
```

#### 4️⃣ 更新配置

将 ID 填入你 Fork 的仓库的 `wrangler.jsonc`。

#### 5️⃣ 推送代码

```bash
git add wrangler.jsonc
git commit -m "chore: update wrangler config"
git push
```

GitHub Actions 会自动部署！

---

## 🧪 本地开发

想先在本地试试？

```bash
# 1. 启动开发服务器
npm run dev

# 2. 打开浏览器
# 访问 http://localhost:5173
# 密码: fitness2024
```

## 📱 首次使用

### 1. 登录

首次访问应用时，你会自动跳转到登录页面。

- 输入你在 `wrangler.jsonc` 中设置的密码
- 勾选"记住我"可以保持登录状态
- 点击"进入"

> 💡 **提示**：如果直接访问 Dashboard 或其他页面时遇到 401 错误，说明未登录。请访问 `/login` 路径登录。

### 2. 添加第一条运动记录

登录成功后：
- 点击右下角 "+" 按钮
- 选择运动类型（如：跑步 🏃）
- 填写时长和强度
- 保存

### 3. 查看统计

Dashboard 会自动显示：
- 本周运动次数
- 总时长
- 消耗热量
- 类型分布

### 4. 创建运动计划

- 点击顶部 📋 图标
- 创建新计划（如：每周跑步 3 次）
- 系统自动跟踪执行情况

### 5. 自定义运动类型

- 点击顶部 🏷️ 图标
- 添加自定义类型（如：篮球 🏀）
- 选择颜色和分类

## 🎨 界面预览

```
┌─────────────────────────────────────┐
│  💪 健身追踪                        │
│  ┌─────┐ ┌─────┐ ┌─────┐          │
│  │ 15  │ │ 8h  │ │2100 │          │
│  │次数 │ │时长 │ │卡路里│         │
│  └─────┘ └─────┘ └─────┘          │
│                                     │
│  📊 运动类型排行                    │
│  🏃 跑步        ████████░ 8次      │
│  🚴 骑行        ████░░░░░ 4次      │
│  🏊 游泳        ███░░░░░░ 3次      │
│                                     │
│  📅 本月日历                        │
│  [日历网格显示运动记录]            │
│                                     │
│              [+ 添加记录]           │
└─────────────────────────────────────┘
```

## 🔧 常见问题

### Q: 登录时出现 "会话创建失败" 或 "请求格式错误"？

A: 这通常是 KV namespace 的 `binding` 名称配置错误导致的。

**检查步骤**：
1. 打开 `wrangler.jsonc`
2. 确保 `kv_namespaces` 中的 `binding` 是 `"SESSIONS"`（不是 `"SESSIONS_xxx"` 之类的名称）
3. 确保 `d1_databases` 中的 `binding` 是 `"DB"`

**常见原因**：Wrangler 创建资源时可能自动生成带后缀的 binding 名称，但代码中使用的是 `env.SESSIONS` 和 `env.DB`。

### Q: wrangler.jsonc 出现重复配置块？

A: Wrangler 创建资源后会自动追加配置到文件末尾。

**解决方法**：
1. 删除文件末尾自动追加的 `d1_databases` 或 `kv_namespaces` 块
2. 只保留原有的配置结构
3. 将新创建的 ID 手动填入原有配置中
4. 确保 `migrations_dir` 字段没有被删除

### Q: 访问页面时出现 401 错误？

A: 这说明你还未登录。

**解决方法**：
1. 访问 `/login` 路径
2. 输入你在 `wrangler.jsonc` 中设置的 `ADMIN_PASSWORD`
3. 登录后即可正常使用

> 💡 部署后首次访问应该会自动跳转到登录页。如果没有，请手动访问 `/login`。

### Q: 忘记密码了怎么办？

A: 两种方式：

**方式一**：在 `wrangler.jsonc` 中修改密码，重新部署
```bash
npm run deploy
```

**方式二**：使用 Secret
```bash
npx wrangler secret put ADMIN_PASSWORD
```

### Q: 数据存储在哪里？

A: 所有数据存储在 Cloudflare D1 数据库中（类似 SQLite），完全私有和安全。

### Q: 可以导出数据吗？

A: 可以！使用以下命令：
```bash
npx wrangler d1 export fitness-db --remote --output backup.sql
```

### Q: 免费版有限制吗？

A: Cloudflare Workers 免费版：
- ✅ 每天 100,000 次请求
- ✅ D1 数据库 5GB 存储
- ✅ KV 存储 1GB
- ✅ 对个人使用完全够用

### Q: 支持多用户吗？

A: 当前版本是单用户设计。多用户支持在路线图中。

### Q: 可以使用自己的域名吗？

A: 可以！在 Cloudflare Dashboard 中配置自定义域名。

## 📚 下一步

- 📖 阅读 [完整文档](README.md)
- 🚀 查看 [部署指南](DEPLOYMENT.md)
- 🤝 了解 [贡献指南](CONTRIBUTING.md)
- 💬 加入 [讨论区](https://github.com/EmptyEmeraldTablet/my-fitness-app-public/discussions)

## 🆘 需要帮助？

- 💬 [GitHub Discussions](https://github.com/EmptyEmeraldTablet/my-fitness-app-public/discussions) - 提问和讨论
- 🐛 [GitHub Issues](https://github.com/EmptyEmeraldTablet/my-fitness-app-public/issues) - 报告 Bug
- 📧 Email: your-email@example.com

## ⭐ 支持项目

如果这个项目对你有帮助：

1. 给个 ⭐️ Star
2. 分享给朋友
3. 贡献代码或文档


---

<div align="center">

**开始你的健身之旅！💪**

Made with ❤️ and ☕

</div>
