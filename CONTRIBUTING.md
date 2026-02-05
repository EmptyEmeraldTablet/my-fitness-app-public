# 贡献指南

感谢你考虑为本项目做贡献！

## 🎯 贡献方式

### 报告 Bug

在提交 Bug 报告前，请：

1. 检查 [现有 Issues](https://github.com/EmptyEmeraldTablet/my-fitness-app-public/issues) 是否已有类似问题
2. 确认问题可以稳定复现
3. 收集以下信息：
   - 浏览器版本
   - 操作系统
   - 复现步骤
   - 预期行为 vs 实际行为
   - 截图或错误日志

**提交 Issue 时请使用以下模板**：

```markdown
### Bug 描述
简要描述问题

### 复现步骤
1. 进入 '...'
2. 点击 '...'
3. 滚动到 '...'
4. 看到错误

### 预期行为
应该发生什么

### 实际行为
实际发生了什么

### 截图
如果适用，添加截图

### 环境信息
- 操作系统: [e.g. Windows 11]
- 浏览器: [e.g. Chrome 120]
- 版本: [e.g. v1.0.0]
```

### 功能建议

欢迎提出新功能建议！请：

1. 检查是否已有类似建议
2. 详细描述功能的用例和价值
3. 考虑是否有替代方案

### 提交代码

1. **Fork 仓库**
   
   点击页面右上角的 Fork 按钮

2. **克隆你的 Fork**
   
   ```bash
   git clone https://github.com/EmptyEmeraldTablet/my-fitness-app-public.git
   cd my-fitness-app-public
   ```

3. **创建特性分支**
   
   ```bash
   git checkout -b feature/amazing-feature
   ```
   
   分支命名规范：
   - `feature/xxx` - 新功能
   - `fix/xxx` - Bug 修复
   - `docs/xxx` - 文档更新
   - `refactor/xxx` - 代码重构
   - `test/xxx` - 测试相关

4. **安装依赖**
   
   ```bash
   npm install
   ```

5. **开发**
   
   ```bash
   npm run dev
   ```
   
   - 遵循现有代码风格
   - 添加必要的注释
   - 更新相关文档

6. **测试**
   
   ```bash
   npm run type-check  # TypeScript 类型检查
   npm run test        # 运行测试
   ```

7. **提交更改**
   
   ```bash
   git add .
   git commit -m "feat: add amazing feature"
   ```
   
   **Commit 消息规范** (遵循 Conventional Commits)：
   
   ```
   <type>(<scope>): <subject>
   
   <body>
   
   <footer>
   ```
   
   **Type 类型**：
   - `feat`: 新功能
   - `fix`: Bug 修复
   - `docs`: 文档更新
   - `style`: 代码格式（不影响功能）
   - `refactor`: 重构
   - `test`: 测试相关
   - `chore`: 构建/工具链更新
   
   **示例**：
   ```
   feat(workout): add custom workout type support
   
   - Allow users to create custom workout types
   - Add icon and color picker
   - Update API to handle custom types
   
   Closes #123
   ```

8. **推送到 GitHub**
   
   ```bash
   git push origin feature/amazing-feature
   ```

9. **创建 Pull Request**
   
   - 访问你的 Fork 页面
   - 点击 "New Pull Request"
   - 填写 PR 模板
   - 等待审核

## 📝 代码规范

### TypeScript

- 使用 TypeScript 严格模式
- 所有函数都应有类型标注
- 优先使用接口（interface）而非类型别名（type）
- 避免使用 `any`

```typescript
// ✅ 好的写法
interface Workout {
  id: number
  type: string
  duration: number
}

function createWorkout(data: Workout): Promise<Workout> {
  // ...
}

// ❌ 避免
function createWorkout(data: any) {
  // ...
}
```

### Vue 组件

- 使用 Composition API（`<script setup>`）
- Props 和 Emits 都需要类型定义
- 使用 `ref` 和 `computed` 管理响应式状态
- 组件文件名使用 PascalCase

```vue
<script setup lang="ts">
import { ref, computed } from 'vue'

interface Props {
  workout: Workout
}

const props = defineProps<Props>()
const emit = defineEmits<{
  delete: [id: number]
  update: [workout: Workout]
}>()

const isActive = ref(false)
const displayName = computed(() => props.workout.type)
</script>
```

### CSS/Tailwind

- 优先使用 Tailwind 实用类
- 自定义样式放在 `<style scoped>` 中
- 使用语义化的类名

```vue
<!-- ✅ 好的写法 -->
<div class="flex items-center gap-4 p-4 rounded-lg bg-white shadow-sm">
  <span class="text-lg font-semibold text-gray-900">{{ title }}</span>
</div>

<!-- ❌ 避免行内样式 -->
<div style="display: flex; padding: 16px;">
  <span style="font-size: 18px;">{{ title }}</span>
</div>
```

### 命名规范

- **文件名**: PascalCase (组件) 或 camelCase (工具函数)
  - `WorkoutCard.vue`
  - `useCalendar.ts`

- **变量名**: camelCase
  - `workoutCount`
  - `isLoading`

- **常量**: UPPER_SNAKE_CASE
  - `API_BASE_URL`
  - `MAX_RETRIES`

- **接口/类型**: PascalCase
  - `WorkoutType`
  - `CreateWorkoutDto`

## 🧪 测试

### 单元测试

使用 Vitest 编写测试：

```typescript
import { describe, it, expect } from 'vitest'
import { calculateCalories } from './date'

describe('calculateCalories', () => {
  it('should calculate calories correctly for running', () => {
    const calories = calculateCalories('running', 30, 3)
    expect(calories).toBeGreaterThan(0)
  })

  it('should handle custom workout types', () => {
    const calories = calculateCalories('custom', 60, 4, 99, 'cardio')
    expect(calories).toBeDefined()
  })
})
```

### 组件测试

```typescript
import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import WorkoutCard from './WorkoutCard.vue'

describe('WorkoutCard', () => {
  it('renders workout information', () => {
    const workout = {
      id: 1,
      type: 'running',
      duration: 30,
      date: '2026-02-05'
    }
    
    const wrapper = mount(WorkoutCard, {
      props: { workout }
    })
    
    expect(wrapper.text()).toContain('running')
    expect(wrapper.text()).toContain('30')
  })
})
```

### 运行测试

```bash
npm run test          # 监视模式
npm run test:run      # 单次运行
npm run test:coverage # 覆盖率报告
```

## 📚 文档

更新文档和更新代码同样重要！

### README.md

- 添加新功能时更新功能列表
- API 变更时更新接口文档
- 添加必要的使用示例

### 代码注释

```typescript
/**
 * 计算运动消耗的卡路里
 * 
 * @param type - 运动类型（如 'running', 'cycling'）
 * @param duration - 运动时长（分钟）
 * @param intensity - 运动强度（1-5）
 * @param workoutTypeId - 自定义类型 ID（可选）
 * @param category - 运动类别（可选）
 * @returns 预计消耗的卡路里数
 * 
 * @example
 * ```ts
 * const calories = calculateCalories('running', 30, 4)
 * console.log(calories) // 约 350
 * ```
 */
export function calculateCalories(
  type: string,
  duration: number,
  intensity: number,
  workoutTypeId?: number,
  category?: string
): number {
  // 实现...
}
```

## 🔄 Pull Request 流程

### PR 检查清单

提交 PR 前确认：

- [ ] 代码通过 TypeScript 类型检查 (`npm run type-check`)
- [ ] 所有测试通过 (`npm run test:run`)
- [ ] 代码遵循项目风格
- [ ] 添加了必要的文档
- [ ] 提交信息遵循规范
- [ ] PR 描述清晰完整

### PR 模板

```markdown
## 变更类型
- [ ] Bug 修复
- [ ] 新功能
- [ ] 文档更新
- [ ] 代码重构
- [ ] 性能优化
- [ ] 测试更新

## 变更描述
描述你的修改内容

## 相关 Issue
Closes #123

## 测试
如何测试这些变更？

## 截图（如适用）
添加截图展示变更

## 检查清单
- [ ] 代码通过类型检查
- [ ] 测试已通过
- [ ] 文档已更新
- [ ] Commit 信息符合规范
```

### 审核过程

1. 自动化检查（CI）
2. 代码审核
3. 测试验证
4. 合并到主分支

## 💡 开发技巧

### 本地调试

```bash
# 前端调试
npm run dev:vite

# 后端调试
npm run dev:workers

# 查看数据库
npm run db:studio
```

### 查看实时日志

```bash
npx wrangler tail
```

### 常用命令

```bash
# 类型检查
npm run type-check

# 运行测试
npm run test

# 构建
npm run build

# 本地预览构建结果
npm run preview
```

## 🎨 UI/UX 指南

### 设计原则

- **简洁**: 避免不必要的元素
- **一致**: 保持统一的视觉风格
- **响应式**: 适配各种屏幕尺寸
- **可访问性**: 考虑无障碍设计

### 颜色使用

```javascript
// 主色调
primary: '#3b82f6'    // 蓝色
success: '#22c55e'    // 绿色
warning: '#f59e0b'    // 橙色
danger: '#ef4444'     // 红色

// 文字颜色
text-primary: '#1f2937'
text-secondary: '#6b7280'
text-muted: '#9ca3af'
```

### 间距规范

使用 Tailwind 的间距系统：
- 小间距: `gap-2` (8px)
- 中间距: `gap-4` (16px)
- 大间距: `gap-6` (24px)

## 📞 联系方式

- GitHub Issues: [提交问题](https://github.com/EmptyEmeraldTablet/my-fitness-app-public/issues)
- GitHub Discussions: [讨论区](https://github.com/EmptyEmeraldTablet/my-fitness-app-public/discussions)

## 📜 许可证

通过贡献代码，你同意你的贡献将在 [MIT License](LICENSE) 下发布。

---

再次感谢你的贡献！每一个 PR 都让这个项目变得更好 ❤️
