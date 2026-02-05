# GitHub Actions 自动化部署配置

本项目使用 GitHub Actions 实现自动化测试和部署。

## 🔧 配置步骤

### 1. 获取 Cloudflare API Token

1. 访问 [Cloudflare Dashboard](https://dash.cloudflare.com/profile/api-tokens)
2. 点击 "Create Token"
3. 使用 "Edit Cloudflare Workers" 模板
4. 配置权限：
   - Account > Workers Scripts > Edit
   - Account > Account Settings > Read
5. 点击 "Continue to summary" → "Create Token"
6. **复制生成的 Token**（只会显示一次）

### 2. 获取 Account ID

1. 访问 [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. 选择你的账户
3. 在右侧找到 "Account ID" 并复制

### 3. 配置 GitHub Secrets

1. 进入你的 GitHub 仓库
2. 点击 "Settings" → "Secrets and variables" → "Actions"
3. 点击 "New repository secret"
4. 添加以下两个 Secret：

   **CLOUDFLARE_API_TOKEN**
   - Name: `CLOUDFLARE_API_TOKEN`
   - Value: 粘贴你的 API Token

   **CLOUDFLARE_ACCOUNT_ID**
   - Name: `CLOUDFLARE_ACCOUNT_ID`
   - Value: 粘贴你的 Account ID

### 4. 推送代码触发部署

```bash
git add .
git commit -m "feat: enable CI/CD"
git push origin main
```

## 🚀 工作流说明

### 触发条件

- 推送到 `main` 分支 → 自动测试并部署
- 创建 Pull Request → 仅运行测试
- 手动触发 → 在 GitHub Actions 页面点击 "Run workflow"

### 工作流程

```
┌─────────────┐
│  Push Code  │
└──────┬──────┘
       │
       ▼
┌──────────────────┐
│  Type Check      │  ← 检查 TypeScript 类型
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Run Tests       │  ← 运行单元测试
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Build           │  ← 构建前端和后端
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Deploy          │  ← 部署到 Cloudflare
└──────────────────┘
```

### Job 详情

#### 1. Test Job
- 运行环境: Ubuntu Latest
- 步骤:
  - 检出代码
  - 安装 Node.js 18
  - 安装依赖
  - 类型检查 (`npm run type-check`)
  - 运行测试 (`npm run test:run`)

#### 2. Deploy Job
- 仅在推送到 main 分支时运行
- 依赖 Test Job 成功
- 步骤:
  - 检出代码
  - 安装 Node.js 18
  - 安装依赖
  - 构建项目 (`npm run build`)
  - 部署到 Cloudflare Workers

## 📊 查看部署状态

### GitHub Actions 页面

1. 访问仓库的 "Actions" 标签
2. 查看最近的 Workflow runs
3. 点击具体的 run 查看详细日志

### 状态徽章

在 README.md 中添加状态徽章：

```markdown
[![Deploy](https://github.com/EmptyEmeraldTablet/my-fitness-app-public/actions/workflows/deploy.yml/badge.svg)](https://github.com/EmptyEmeraldTablet/my-fitness-app-public/actions/workflows/deploy.yml)
```

## 🔍 故障排查

### 部署失败

**检查 API Token 权限**:
- 确认 Token 有 "Edit Workers" 权限
- 确认 Token 未过期

**检查 Account ID**:
- 确认 Account ID 正确
- 在 Cloudflare Dashboard 中验证

**查看详细日志**:
- 在 GitHub Actions 中点击失败的 run
- 展开 "Deploy to Cloudflare Workers" 步骤
- 查看错误信息

### 测试失败

**本地测试**:
```bash
npm run type-check
npm run test:run
```

**修复后重新推送**:
```bash
git add .
git commit -m "fix: resolve test failures"
git push
```

## 🛠️ 高级配置

### 多环境部署

创建 `.github/workflows/deploy-staging.yml`:

```yaml
name: Deploy to Staging

on:
  push:
    branches:
      - develop

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run build
      - uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          command: deploy --config wrangler.staging.jsonc
```

### 部署前检查

在 `deploy.yml` 中添加：

```yaml
- name: Lint
  run: npm run lint

- name: Check bundle size
  run: npm run build && ls -lh dist/
```

### 通知

部署成功后发送通知：

```yaml
- name: Notify success
  if: success()
  uses: 8398a7/action-slack@v3
  with:
    status: ${{ job.status }}
    text: 'Deployment succeeded! 🎉'
    webhook_url: ${{ secrets.SLACK_WEBHOOK }}
```

## 📚 相关文档

- [GitHub Actions 文档](https://docs.github.com/en/actions)
- [Cloudflare Wrangler Action](https://github.com/cloudflare/wrangler-action)
- [Cloudflare API Tokens](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/)

## 💡 最佳实践

1. **保护主分支**: 在 GitHub 设置中启用分支保护规则
2. **必须通过测试**: 设置 "Require status checks to pass"
3. **代码审查**: 启用 "Require pull request reviews"
4. **自动合并**: 测试通过后自动合并 PR（可选）
5. **定期更新依赖**: 使用 Dependabot 自动更新依赖

---

如有问题，请查看 [故障排查](#故障排查) 或提交 Issue。
