# 健身追踪应用 - 第二阶段功能规划

## 📋 需求概述

基于当前的运动记录功能，增加智能规划、农历支持和履约激励系统，帮助用户更好地坚持运动计划。

---

## 🎯 核心功能

### 0. 完整日历组件与农历支持

**需求分析：**
- 当前仅有基础月视图，需要升级为功能完整的日历组件
- 支持农历日期显示，方便用户查看传统节日和特殊日期

**技术方案：**

#### 方案A：使用成熟的日历库（推荐）
```bash
# 农历计算库
npm install lunar-javascript
# 或者
npm install lunar-typescript

# 可选：完整日历UI组件（如需要）
npm install @fullcalendar/vue3 @fullcalendar/daygrid
```

**优点：**
- `lunar-javascript`：轻量级，专注农历计算
- 准确的农历转换算法（支持1900-2100年）
- 包含节气、节日、生肖等信息

**缺点：**
- 需要额外依赖

#### 方案B：自实现简易日历组件
```bash
# 仅使用农历计算库
npm install lunar-javascript
```

**实现步骤：**
1. 创建 `CalendarView.vue` 组件
2. 集成 `lunar-javascript` 进行日期转换
3. 支持多种显示模式：月视图、周视图
4. 添加农历显示切换开关

**数据结构设计：**
```typescript
interface CalendarDay {
  date: string              // 公历日期 YYYY-MM-DD
  lunarDate: {
    year: number           // 农历年
    month: number          // 农历月
    day: number            // 农历日
    monthCn: string        // 月份中文（正月、二月）
    dayCn: string          // 日期中文（初一、十五）
    festival?: string      // 节日名称
    term?: string          // 节气
  }
  isToday: boolean
  isWeekend: boolean
  workouts: Workout[]      // 当日运动记录
  plannedWorkout?: PlannedWorkout  // 计划运动
  isRestDay: boolean       // 是否为休息日
  isMarkedLunar: boolean   // 是否为标记的农历日期
}
```

**推荐方案：** 方案B - 自实现日历 + lunar-javascript

---

### 1. 运动间隔设定与预测系统

**需求分析：**
- 用户为每种运动类型设定间隔天数（如：跑步每3天、力量训练每2天）
- 基于最近一次实际运动日期，自动预测未来的建议运动日期
- 标记履约情况：按时运动 ✅、提前运动 🎯、延迟运动 ⚠️

**数据模型设计：**

```typescript
// 运动计划配置
interface WorkoutPlan {
  id: number
  workoutType: WorkoutType    // 运动类型
  intervalDays: number        // 间隔天数
  lastWorkoutDate: string     // 最近一次运动日期（自动更新）
  nextPlannedDate: string     // 下一次计划日期（自动计算）
  isActive: boolean           // 是否启用此计划
  createdAt: string
  updatedAt: string
}

// 预测的运动日期
interface PlannedWorkout {
  date: string
  workoutType: WorkoutType
  planId: number
  status: 'pending' | 'completed' | 'skipped'
  completedDate?: string      // 实际完成日期
  complianceType?: 'ontime' | 'early' | 'late'  // 履约类型
}

// 履约记录
interface ComplianceRecord {
  id: number
  planId: number
  plannedDate: string
  actualDate: string
  daysDiff: number            // 差异天数（负数=提前，正数=延迟）
  complianceType: 'ontime' | 'early' | 'late'
  createdAt: string
}
```

**数据库表结构：**

```sql
-- 运动计划表
CREATE TABLE workout_plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workout_type TEXT NOT NULL,
  interval_days INTEGER NOT NULL CHECK(interval_days > 0),
  last_workout_date TEXT,
  next_planned_date TEXT,
  is_active INTEGER DEFAULT 1,
  user_id TEXT NOT NULL DEFAULT 'single_user',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 履约记录表
CREATE TABLE compliance_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  plan_id INTEGER NOT NULL,
  planned_date TEXT NOT NULL,
  actual_date TEXT NOT NULL,
  days_diff INTEGER NOT NULL,
  compliance_type TEXT NOT NULL CHECK(compliance_type IN ('ontime', 'early', 'late')),
  user_id TEXT NOT NULL DEFAULT 'single_user',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (plan_id) REFERENCES workout_plans(id) ON DELETE CASCADE
);

CREATE INDEX idx_plans_type ON workout_plans(workout_type);
CREATE INDEX idx_plans_user ON workout_plans(user_id);
CREATE INDEX idx_compliance_plan ON compliance_records(plan_id);
```

**算法逻辑：**

```typescript
// 计算下一次计划日期
function calculateNextPlannedDate(
  lastWorkoutDate: string, 
  intervalDays: number
): string {
  const last = new Date(lastWorkoutDate)
  last.setDate(last.getDate() + intervalDays)
  return last.toISOString().split('T')[0]
}

// 检查履约情况
function checkCompliance(
  plannedDate: string, 
  actualDate: string
): 'ontime' | 'early' | 'late' {
  const planned = new Date(plannedDate).getTime()
  const actual = new Date(actualDate).getTime()
  const diff = Math.floor((actual - planned) / (1000 * 60 * 60 * 24))
  
  if (diff === 0) return 'ontime'
  if (diff < 0) return 'early'
  return 'late'
}

// 预测未来30天的计划
function generatePlannedWorkouts(
  plans: WorkoutPlan[], 
  restDays: RestDay[]
): PlannedWorkout[] {
  const planned: PlannedWorkout[] = []
  const today = new Date()
  const endDate = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)
  
  plans.forEach(plan => {
    if (!plan.isActive || !plan.lastWorkoutDate) return
    
    let nextDate = new Date(plan.nextPlannedDate)
    
    while (nextDate <= endDate) {
      // 跳过休息日
      const dateStr = nextDate.toISOString().split('T')[0]
      const isRestDay = restDays.some(r => r.date === dateStr)
      
      if (!isRestDay) {
        planned.push({
          date: dateStr,
          workoutType: plan.workoutType,
          planId: plan.id,
          status: 'pending'
        })
      }
      
      // 如果是休息日，延后一天
      nextDate.setDate(nextDate.getDate() + (isRestDay ? 1 : plan.intervalDays))
    }
  })
  
  return planned
}
```

**UI展示策略：**
- 日历格子上显示多种标记：
  - 实心圆点：已完成运动
  - 空心圆点：计划运动
  - 金色边框：按时履约 ✅
  - 绿色边框：提前完成 🎯
  - 橙色边框：延迟完成 ⚠️

---

### 2. 休息日管理系统

**需求分析：**
- 用户可标记特定日期为"休息日"（考试、会议、出差等）
- 休息日会自动调整运动计划，延后预测日期
- 支持批量添加、删除休息日

**数据模型设计：**

```typescript
interface RestDay {
  id: number
  date: string
  reason: string              // 原因（考试、会议、出差等）
  category: 'work' | 'personal' | 'health' | 'travel' | 'other'
  isRecurring: boolean        // 是否周期性（如每周日）
  recurringPattern?: {
    type: 'weekly' | 'monthly'
    value: number             // 周几 (0-6) 或 几号 (1-31)
  }
  createdAt: string
}
```

**数据库表结构：**

```sql
CREATE TABLE rest_days (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  reason TEXT NOT NULL,
  category TEXT NOT NULL CHECK(category IN ('work', 'personal', 'health', 'travel', 'other')),
  is_recurring INTEGER DEFAULT 0,
  recurring_type TEXT,        -- 'weekly' 或 'monthly'
  recurring_value INTEGER,    -- 0-6 (周几) 或 1-31 (几号)
  user_id TEXT NOT NULL DEFAULT 'single_user',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_rest_days_date ON rest_days(date);
CREATE INDEX idx_rest_days_user ON rest_days(user_id);
```

**功能实现：**

```typescript
// 检查某日期是否为休息日
function isRestDay(date: string, restDays: RestDay[]): boolean {
  const d = new Date(date)
  
  return restDays.some(rest => {
    // 直接匹配
    if (rest.date === date) return true
    
    // 周期性匹配
    if (rest.isRecurring && rest.recurringPattern) {
      if (rest.recurringPattern.type === 'weekly') {
        return d.getDay() === rest.recurringPattern.value
      }
      if (rest.recurringPattern.type === 'monthly') {
        return d.getDate() === rest.recurringPattern.value
      }
    }
    
    return false
  })
}

// 调整计划日期，跳过休息日
function adjustForRestDays(
  plannedDate: string, 
  restDays: RestDay[]
): string {
  let adjusted = new Date(plannedDate)
  
  while (isRestDay(adjusted.toISOString().split('T')[0], restDays)) {
    adjusted.setDate(adjusted.getDate() + 1)
  }
  
  return adjusted.toISOString().split('T')[0]
}
```

**UI组件：**
- `RestDayModal.vue`：添加/编辑休息日
- 日历上用特殊标记显示休息日（如灰色背景 + 图标）
- 支持快速添加常见原因（预设选项）

---

### 3. 农历日期标记系统

**需求分析：**
- 用户可标记特定农历日期（如每月初一、十五）
- 自动计算并在日历上高亮显示
- 可用于传统节日、特殊纪念日等

**数据模型设计：**

```typescript
interface LunarMarker {
  id: number
  type: 'monthly' | 'yearly' | 'once'
  lunarMonth?: number         // 农历月份 (1-12)，yearly时需要
  lunarDay: number            // 农历日期 (1-30)
  label: string               // 标签名称
  color: string               // 标记颜色
  icon?: string               // 可选图标
  isActive: boolean
  createdAt: string
}
```

**数据库表结构：**

```sql
CREATE TABLE lunar_markers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL CHECK(type IN ('monthly', 'yearly', 'once')),
  lunar_month INTEGER,        -- 1-12，yearly时需要
  lunar_day INTEGER NOT NULL, -- 1-30
  label TEXT NOT NULL,
  color TEXT NOT NULL,
  icon TEXT,
  is_active INTEGER DEFAULT 1,
  user_id TEXT NOT NULL DEFAULT 'single_user',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_lunar_markers_user ON lunar_markers(user_id);
```

**功能实现：**

```typescript
import Lunar from 'lunar-javascript'

// 检查某日期是否匹配农历标记
function matchesLunarMarker(
  date: string, 
  marker: LunarMarker
): boolean {
  const lunar = Lunar.fromDate(new Date(date))
  const lunarDay = lunar.getDay()
  const lunarMonth = lunar.getMonth()
  
  if (marker.type === 'monthly') {
    return lunarDay === marker.lunarDay
  }
  
  if (marker.type === 'yearly') {
    return lunarDay === marker.lunarDay && 
           lunarMonth === marker.lunarMonth
  }
  
  if (marker.type === 'once') {
    // 需要转换为公历后比较
    return false // 暂不实现
  }
  
  return false
}

// 获取日历某天的农历信息
function getLunarInfo(date: string) {
  const lunar = Lunar.fromDate(new Date(date))
  
  return {
    year: lunar.getYear(),
    month: lunar.getMonth(),
    day: lunar.getDay(),
    monthCn: lunar.getMonthInChinese(),
    dayCn: lunar.getDayInChinese(),
    festival: lunar.getFestivals().join('，'),
    term: lunar.getJieQi()
  }
}
```

**预设标记建议：**
- 每月初一、十五（传统吃素日）
- 重要传统节日（春节、端午、中秋等）
- 二十四节气

---

## 🏗️ 实现架构

### 前端组件结构

```
src/
├── components/
│   ├── calendar/
│   │   ├── CalendarView.vue           # 主日历组件
│   │   ├── CalendarDay.vue            # 单日格子组件
│   │   ├── LunarInfo.vue              # 农历信息显示
│   │   └── CalendarLegend.vue         # 图例说明
│   ├── planning/
│   │   ├── WorkoutPlanManager.vue     # 运动计划管理
│   │   ├── PlanCard.vue               # 单个计划卡片
│   │   └── ComplianceStats.vue        # 履约统计
│   ├── restday/
│   │   ├── RestDayModal.vue           # 休息日添加/编辑
│   │   └── RestDayList.vue            # 休息日列表
│   └── lunar/
│       ├── LunarMarkerModal.vue       # 农历标记管理
│       └── LunarMarkerList.vue        # 农历标记列表
```

### Store状态管理

```typescript
// stores/plans.ts - 运动计划
interface PlansState {
  plans: WorkoutPlan[]
  plannedWorkouts: PlannedWorkout[]
  complianceRecords: ComplianceRecord[]
}

// stores/restdays.ts - 休息日
interface RestDaysState {
  restDays: RestDay[]
}

// stores/lunar.ts - 农历标记
interface LunarState {
  markers: LunarMarker[]
  showLunar: boolean  // 是否显示农历
}
```

### API接口设计

```typescript
// 运动计划
GET    /api/plans                    # 获取所有计划
POST   /api/plans                    # 创建计划
PUT    /api/plans/:id                # 更新计划
DELETE /api/plans/:id                # 删除计划
GET    /api/plans/predicted          # 获取预测的运动日期
GET    /api/compliance               # 获取履约记录

// 休息日
GET    /api/rest-days                # 获取休息日列表
POST   /api/rest-days                # 添加休息日
DELETE /api/rest-days/:id            # 删除休息日
GET    /api/rest-days/check/:date    # 检查某日是否为休息日

// 农历标记
GET    /api/lunar-markers            # 获取农历标记
POST   /api/lunar-markers            # 添加标记
PUT    /api/lunar-markers/:id        # 更新标记
DELETE /api/lunar-markers/:id        # 删除标记
GET    /api/lunar-markers/dates      # 获取未来匹配的日期
```

---

## 📊 UI/UX设计要点

### 日历视图增强

```
┌─────────────────────────────────────────┐
│  2026年2月 (农历乙巳年)      [显示农历]  │
├─────────────────────────────────────────┤
│  日   一   二   三   四   五   六        │
├─────────────────────────────────────────┤
│      1    2    3    4    5    6    7    │
│     初三  初四  初五  立春  初七  初八  初九│
│      •         ○    🏃×2              │  
│                     ✅                 │
├─────────────────────────────────────────┤
│  图例：                                 │
│  • 已完成  ○ 计划  ✅ 按时  🎯 提前  ⚠️ 延迟│
│  🌙 农历标记  🚫 休息日                 │
└─────────────────────────────────────────┘
```

### 颜色编码系统

- **运动记录**：各运动类型的主题色
- **计划运动**：淡色边框，空心圆点
- **履约状态**：
  - 金色：按时完成 (#FFD700)
  - 绿色：提前完成 (#22C55E)
  - 橙色：延迟完成 (#F97316)
- **休息日**：灰色背景 + 🚫 图标
- **农历标记**：用户自定义颜色 + 🌙 图标

### 交互设计

1. **点击日期**：显示详情弹窗
   - 当日运动记录
   - 计划运动
   - 农历信息
   - 快速添加运动/休息日

2. **长按日期**（移动端）/右键（桌面端）：快捷菜单
   - 添加运动
   - 标记为休息日
   - 添加农历标记

3. **拖拽支持**：计划运动可拖拽调整日期

---

## 🔄 实施步骤

### Phase 2.1：基础日历与农历 (1-2周)

1. 安装依赖：`npm install lunar-javascript`
2. 创建 `CalendarView.vue` 组件
3. 集成农历计算和显示
4. 迁移现有月视图到新日历
5. 添加农历显示开关

**验收标准：**
- ✅ 日历正确显示当月所有日期
- ✅ 准确显示农历日期、节气、节日
- ✅ 可切换显示/隐藏农历
- ✅ 现有运动记录正确显示

### Phase 2.2：运动计划系统 (2-3周)

1. 数据库迁移：创建 `workout_plans` 和 `compliance_records` 表
2. 创建 Store：`stores/plans.ts`
3. 开发计划管理界面：`WorkoutPlanManager.vue`
4. 实现预测算法
5. 在日历上显示计划运动
6. 记录履约情况

**验收标准：**
- ✅ 可为每种运动设定间隔天数
- ✅ 自动计算未来30天的建议日期
- ✅ 添加运动时自动检测履约状态
- ✅ 日历上正确显示计划和履约标记
- ✅ 统计页面显示履约率

### Phase 2.3：休息日管理 (1周)

1. 数据库迁移：创建 `rest_days` 表
2. 创建 Store：`stores/restdays.ts`
3. 开发休息日管理界面：`RestDayModal.vue`
4. 实现日期调整算法
5. 日历上显示休息日标记

**验收标准：**
- ✅ 可添加单次或周期性休息日
- ✅ 计划日期自动跳过休息日
- ✅ 日历上清晰标记休息日
- ✅ 可批量管理休息日

### Phase 2.4：农历标记系统 (1周)

1. 数据库迁移：创建 `lunar_markers` 表
2. 创建 Store：`stores/lunar.ts`
3. 开发标记管理界面：`LunarMarkerModal.vue`
4. 实现农历匹配算法
5. 日历上显示农历标记

**验收标准：**
- ✅ 可添加每月/每年/单次农历标记
- ✅ 自动计算并高亮匹配日期
- ✅ 支持自定义颜色和标签
- ✅ 预设常用标记（初一、十五等）

### Phase 2.5：优化与测试 (1周)

1. 性能优化（大数据量日历渲染）
2. 移动端适配
3. 单元测试和集成测试
4. 用户体验优化
5. 文档更新

---

## 🎨 用户场景示例

### 场景1：健身爱好者小李

**目标：**每周跑步3次（间隔2天），每周力量训练2次（间隔3天）

**操作：**
1. 在"运动计划"中添加：
   - 跑步：间隔2天
   - 力量训练：间隔3天
2. 标记每周日为休息日（陪家人）
3. 标记下周三为休息日（公司团建）

**效果：**
- 日历自动显示未来的建议运动日期
- 周日和下周三的计划自动延后
- 每次按时完成运动，获得金色标记 ✅
- 月底查看履约率：90%，鼓励继续坚持

### 场景2：瑜伽爱好者小王

**目标：**每月初一、十五练习瑜伽（传统习俗）

**操作：**
1. 添加农历标记：
   - 每月初一 🌙
   - 每月十五 🌙
2. 设置瑜伽计划：间隔7天

**效果：**
- 日历上初一、十五有月亮标记
- 这些日期也显示瑜伽计划
- 完成后获得特别的文化传承鼓励

---

## 🔧 技术要点

### 性能优化

1. **虚拟滚动**：如果支持多月显示，使用虚拟滚动
2. **计算缓存**：农历转换结果缓存
3. **按需加载**：只计算可见月份的数据
4. **Web Worker**：复杂计算放在后台线程

### 数据同步

1. **乐观更新**：用户操作立即反馈
2. **后台同步**：失败时重试
3. **冲突解决**：以最新数据为准

### 测试策略

1. **单元测试**：
   - 农历转换函数
   - 日期计算算法
   - 履约判断逻辑
   
2. **集成测试**：
   - 计划生成流程
   - 休息日调整流程
   - 数据持久化

3. **E2E测试**：
   - 完整用户流程
   - 跨月边界情况

---

## 📈 未来扩展

### Phase 3潜在功能

1. **智能提醒**：
   - 计划运动前1天推送提醒
   - 连续未运动3天提醒
   
2. **社交功能**：
   - 好友履约对比
   - 运动挑战赛
   
3. **数据分析**：
   - 履约趋势图表
   - 最佳运动时间分析
   - 运动效果预测
   
4. **AI建议**：
   - 基于历史数据优化间隔时间
   - 根据体能自动调整强度

---

## 📝 数据库迁移文件

### 002_add_planning_features.sql

```sql
-- 运动计划表
CREATE TABLE IF NOT EXISTS workout_plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workout_type TEXT NOT NULL,
  interval_days INTEGER NOT NULL CHECK(interval_days > 0),
  last_workout_date TEXT,
  next_planned_date TEXT,
  is_active INTEGER DEFAULT 1,
  user_id TEXT NOT NULL DEFAULT 'single_user',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 履约记录表
CREATE TABLE IF NOT EXISTS compliance_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  plan_id INTEGER NOT NULL,
  planned_date TEXT NOT NULL,
  actual_date TEXT NOT NULL,
  days_diff INTEGER NOT NULL,
  compliance_type TEXT NOT NULL CHECK(compliance_type IN ('ontime', 'early', 'late')),
  user_id TEXT NOT NULL DEFAULT 'single_user',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (plan_id) REFERENCES workout_plans(id) ON DELETE CASCADE
);

-- 休息日表
CREATE TABLE IF NOT EXISTS rest_days (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  reason TEXT NOT NULL,
  category TEXT NOT NULL CHECK(category IN ('work', 'personal', 'health', 'travel', 'other')),
  is_recurring INTEGER DEFAULT 0,
  recurring_type TEXT,
  recurring_value INTEGER,
  user_id TEXT NOT NULL DEFAULT 'single_user',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 农历标记表
CREATE TABLE IF NOT EXISTS lunar_markers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL CHECK(type IN ('monthly', 'yearly', 'once')),
  lunar_month INTEGER,
  lunar_day INTEGER NOT NULL,
  label TEXT NOT NULL,
  color TEXT NOT NULL,
  icon TEXT,
  is_active INTEGER DEFAULT 1,
  user_id TEXT NOT NULL DEFAULT 'single_user',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_plans_type ON workout_plans(workout_type);
CREATE INDEX IF NOT EXISTS idx_plans_user ON workout_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_compliance_plan ON compliance_records(plan_id);
CREATE INDEX IF NOT EXISTS idx_rest_days_date ON rest_days(date);
CREATE INDEX IF NOT EXISTS idx_rest_days_user ON rest_days(user_id);
CREATE INDEX IF NOT EXISTS idx_lunar_markers_user ON lunar_markers(user_id);
```

---

## ✅ 总结

### 核心优势

1. **智能预测**：基于历史数据自动建议运动日期
2. **灵活调整**：休息日自动延后计划，不强制执行
3. **正向激励**：履约标记系统，鼓励持续坚持
4. **文化融合**：农历支持，符合传统习惯
5. **用户友好**：可视化日历，一目了然

### 开发时间估算

- **Phase 2.1**：1-2周（基础日历）
- **Phase 2.2**：2-3周（计划系统）
- **Phase 2.3**：1周（休息日）
- **Phase 2.4**：1周（农历标记）
- **Phase 2.5**：1周（优化测试）

**总计：6-8周**

### 技术栈

- **前端**：Vue 3 + TypeScript + Pinia
- **农历**：lunar-javascript
- **数据库**：SQLite (Cloudflare D1)
- **测试**：Vitest + Testing Library

### 风险评估

- **低风险**：基础日历、数据模型
- **中风险**：复杂算法（需充分测试）
- **高风险**：性能（大数据量优化）

---

**文档版本**：v1.0  
**创建日期**：2026-02-04  
**作者**：GitHub Copilot  
**审核状态**：待审核
