# 📚 文档索引

欢迎！这里是健身追踪应用的完整文档导航。

## 🚀 开始使用

### 新用户必读

1. **[快速开始指南](QUICKSTART.md)** ⚡ **← 从这里开始！**
   - 5 分钟部署教程
   - 命令行操作步骤
   - **重要：binding 配置说明**
   - 首次使用指南
   - 常见问题解答

2. **[README](README.md)** 📖
   - 项目概述和功能特性
   - 技术栈介绍
   - 项目结构说明
   - API 接口文档

3. **[部署指南](DEPLOYMENT.md)** 🚀
   - Cloudflare Workers 详细部署步骤
   - 数据库和 KV 配置
   - **重要：正确的 binding 配置方法**
   - 环境变量设置
   - 自定义域名配置
   - 故障排查指南

## ⚡ 性能优化

### Cloudflare 平台优化

1. **[快速优化指南](docs/QUICK_START_OPTIMIZATION.md)** 🚀 **← 10分钟快速优化！**
   - 最简化实施步骤
   - 10分钟完成核心优化
   - 预期性能提升 50-70%
   - 验证和测试方法
   - 故障排查

2. **[完整优化方案](docs/CLOUDFLARE_OPTIMIZATION.md)** 📊
   - 性能问题诊断
   - Cache API 缓存实施
   - 数据库查询优化
   - 前端请求优化
   - 静态资源优化
   - 性能监控

3. **[优化前后对比](docs/OPTIMIZATION_COMPARISON.md)** 📈
   - 配置对比说明
   - 代码优化示例
   - 性能提升数据
   - 最佳实践总结

### 优化工具

- **[KV 缓存管理器](server/utils/kv-cache.ts)** - 🌟 **推荐!** 使用 KV 进行缓存
- **[KV 缓存指南](docs/KV_CACHE_GUIDE.md)** - KV 缓存完整使用指南
- **[缓存管理器](server/utils/cache.ts)** - Cache API 封装
- **[响应优化](server/utils/response.ts)** - 响应头、ETag、压缩
- **[数据库优化](server/utils/db-optimizer.ts)** - 批量查询、查询缓存
- **[前端缓存](src/utils/request-optimizer.ts)** - 请求去重、本地缓存
- **[性能测试](src/utils/performance-benchmark.ts)** - 基准测试工具

### 测试脚本

- **[test-performance.ps1](test-performance.ps1)** - Windows 性能测试
- **[test-performance.sh](test-performance.sh)** - Linux/Mac 性能测试

## 💻 开发文档

### 开发者指南

1. **[贡献指南](CONTRIBUTING.md)** 🤝
   - 如何贡献代码
   - 代码规范和风格
   - Git 提交规范
   - Pull Request 流程
   - 测试要求

2. **[CI/CD 配置](.github/CI-CD.md)** 🔄
   - GitHub Actions 配置
   - 自动化部署流程
   - 多环境部署策略
   - Secrets 配置

3. **[测试指南](TESTING.md)** 🧪
   - 单元测试编写
   - 集成测试方法
   - E2E 测试场景
   - 测试脚本使用

4. **[更新日志](CHANGELOG.md)** 📝
   - 版本历史
   - 功能变更记录
   - Bug 修复日志
   - 破坏性变更说明

## 📖 API 文档

### 接口说明

详见 [README - API 接口文档](README.md#-api-接口文档)

**主要接口**：
- 认证接口 (`/api/auth/*`) - 登录、登出、状态检查
- 运动记录 (`/api/workouts/*`) - CRUD 操作
- 运动类型 (`/api/workout-types/*`) - 类型管理
- 统计数据 (`/api/stats`) - 数据统计和分析
- 运动计划 (`/api/plans/*`) - 计划管理和依从性
- 休息日 (`/api/rest-days/*`) - 休息日管理
- 农历标记 (`/api/lunar-markers/*`) - 农历事件标记

## 🗃️ 归档文档

以下文档已归档到 `docs/archive/` 目录，仅供参考：

- [Phase 2 规划](docs/archive/PHASE_2_PLANNING.md) - 已完成的功能规划
- [Phase 2 测试](docs/archive/PHASE_2_TESTING.md) - 测试记录
- [数据库修复指南](docs/archive/DATABASE_FIX.md) - 早期部署问题修复
- [运动类型修复](docs/archive/WORKOUT_TYPES_FIX.md) - 历史问题修复记录
- [后端测试文档](docs/archive/TEST_BACKEND.md) - 旧版测试文档
- 运动计划 (`/api/plans/*`)
- 运动类型 (`/api/workout-types/*`)
- 休息日 (`/api/rest-days/*`)
- 农历标记 (`/api/lunar-markers/*`)

## 🔧 配置文档

### 配置文件说明

1. **[wrangler.example.jsonc](wrangler.example.jsonc)**
   - Cloudflare Workers 配置模板
   - 环境变量说明
   - 数据库和 KV 绑定

2. **[package.json](package.json)**
   - 项目依赖
   - 脚本命令
   - 版本信息

3. **[tsconfig.json](tsconfig.json)**
   - TypeScript 配置
   - 编译选项

## 📜 法律文档

1. **[开源协议 (LICENSE)](LICENSE)**
   - MIT License
   - 使用条款

## 🗺️ 按角色查找

### 我是新用户 👋

1. 阅读 [快速开始指南](QUICKSTART.md) ⭐ **5分钟部署**
2. 参考 [README](README.md) 了解功能特性
3. 查看 [常见问题](#常见问题)

### 我想部署自己的实例 🚀

1. 阅读 [快速开始指南](QUICKSTART.md) - **推荐新手**
2. 或查看 [部署指南](DEPLOYMENT.md) - 详细步骤说明
3. **重要**: 注意 binding 名称配置（见文档警告部分）
4. 遇到问题查看 [故障排查](DEPLOYMENT.md#-故障排查)

### 我想贡献代码 🤝

1. 阅读 [贡献指南](CONTRIBUTING.md)
2. 查看 [更新日志](CHANGELOG.md) 了解项目历史
3. 参考 [CI/CD 配置](.github/CI-CD.md) 设置自动化
4. 运行测试：查看 [测试指南](TESTING.md)

### 我想了解技术细节 💻

1. 查看 [README - 技术栈](README.md#-技术栈)
2. 阅读 [项目结构](README.md#-项目结构)
3. 查看 [API 接口文档](README.md#-api-接口文档)
4. 参考代码注释和类型定义

## 🔗 外部资源

### 官方文档

- [Vue.js 文档](https://vuejs.org/)
- [TypeScript 文档](https://www.typescriptlang.org/)
- [Cloudflare Workers 文档](https://developers.cloudflare.com/workers/)
- [Cloudflare D1 文档](https://developers.cloudflare.com/d1/)
- [Tailwind CSS 文档](https://tailwindcss.com/)
- [Pinia 文档](https://pinia.vuejs.org/)

### 社区资源

- [GitHub Repository](https://github.com/EmptyEmeraldTablet/my-fitness-app-public)
- [GitHub Issues](https://github.com/EmptyEmeraldTablet/my-fitness-app-public/issues)
- [GitHub Discussions](https://github.com/EmptyEmeraldTablet/my-fitness-app-public/discussions)

## ❓ 常见问题

### 安装和部署

<details>
<summary><b>Q: 需要什么前置条件？</b></summary>

- Node.js >= 18
- Cloudflare 免费账号
- （可选）GitHub 账号用于自动部署

</details>

<details>
<summary><b>Q: 部署需要多长时间？</b></summary>

首次部署约 5-10 分钟，包括：
- 安装依赖（2分钟）
- 配置 Cloudflare（3分钟）
- 部署应用（2分钟）

</details>

<details>
<summary><b>Q: 登录时出现"会话创建失败"错误？</b></summary>

这通常是 KV namespace 的 binding 名称配置错误。

**检查步骤**：
1. 打开 `wrangler.jsonc`
2. 确保 `kv_namespaces` 中的 `binding` 是 `"SESSIONS"`（不是 `"SESSIONS_xxx"`）
3. 确保 `d1_databases` 中的 `binding` 是 `"DB"`

**原因**: Wrangler 创建资源时可能生成带后缀的 binding 名称，但代码使用的是固定名称。

**解决方法**: 创建资源后，将返回的 ID 手动填入 `wrangler.jsonc` 的 `binding` 字段中：
```bash
npx wrangler d1 create fitness-db
```

</details>

<details>
<summary><b>Q: wrangler.jsonc 出现重复配置？</b></summary>

Wrangler 创建资源后会自动追加配置到文件末尾。

**解决方法**：
1. 删除文件末尾自动追加的配置块
2. 只保留原有配置结构
3. 将新 ID 手动填入原有配置
4. 确保 `migrations_dir` 没有被删除

</details>

<details>
<summary><b>Q: 免费版够用吗？</b></summary>

完全够用！Cloudflare Workers 免费版：
- 每天 100,000 次请求
- D1 数据库 5GB 存储
- KV 存储 1GB

个人使用绰绰有余。

</details>

### 功能使用

<details>
<summary><b>Q: 如何添加自定义运动类型？</b></summary>

1. 点击顶部 🏷️ 图标
2. 点击"+ 添加自定义类型"
3. 填写名称、选择图标和颜色
4. 保存即可使用

</details>

<details>
<summary><b>Q: 卡路里是如何计算的？</b></summary>

基于 MET（代谢当量）值计算：
```
卡路里 = MET × 体重(kg) × 时长(小时) × 强度系数
```

不同运动类型有不同的 MET 值，自定义类型按类别估算。

</details>

<details>
<summary><b>Q: 支持导出数据吗？</b></summary>

目前可通过命令行导出：
```bash
npx wrangler d1 export fitness-db --remote --output backup.sql
```

网页端导出功能在计划中（v1.1.0）。

</details>

### 技术问题

<details>
<summary><b>Q: 忘记密码怎么办？</b></summary>

在 `wrangler.jsonc` 中修改 `ADMIN_PASSWORD`，然后重新部署：
```bash
npm run deploy
```

</details>

<details>
<summary><b>Q: 数据安全吗？</b></summary>

完全安全：
- 数据存储在你自己的 Cloudflare 账户中
- 密码保护访问
- 不会分享给第三方
- 支持定期备份

</details>

<details>
<summary><b>Q: 可以自托管吗？</b></summary>

项目基于 Cloudflare Workers，建议使用 Cloudflare 部署。如需自托管，需要：
- 修改后端以支持 Node.js
- 替换 D1 为其他数据库（如 SQLite/PostgreSQL）
- 自行处理静态文件服务

</details>

## 📞 获取帮助

### 遇到问题？

1. **查看文档** - 先查找相关文档
2. **搜索 Issues** - 看是否有类似问题
3. **提问讨论** - 在 [Discussions](https://github.com/EmptyEmeraldTablet/my-fitness-app-public/discussions) 提问
4. **报告 Bug** - 在 [Issues](https://github.com/EmptyEmeraldTablet/my-fitness-app-public/issues) 提交

### 联系方式

- 💬 GitHub Discussions: 讨论和提问
- 🐛 GitHub Issues: Bug 报告
- 📧 Email: your-email@example.com

## 🎯 快速链接

| 文档 | 用途 | 阅读时间 |
|------|------|----------|
| [快速开始](QUICKSTART.md) | 快速部署 | 5 分钟 |
| [README](README.md) | 项目概述 | 10 分钟 |
| [部署指南](DEPLOYMENT.md) | 详细部署 | 15 分钟 |
| [贡献指南](CONTRIBUTING.md) | 开发规范 | 20 分钟 |
| [更新日志](CHANGELOG.md) | 版本历史 | 5 分钟 |

---

<div align="center">

**文档持续更新中 📝**

如发现文档错误或有改进建议，欢迎提交 PR！

[返回首页](README.md) · [快速开始](QUICKSTART.md) · [GitHub](https://github.com/EmptyEmeraldTablet/my-fitness-app-public)

</div>
