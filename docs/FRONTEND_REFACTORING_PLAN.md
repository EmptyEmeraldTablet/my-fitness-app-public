# 前端重构规划文档

## 📋 文档信息

- **版本**: v1.0
- **创建日期**: 2026-02-05
- **目标**: 基于现有后端 API，重构前端架构，解决状态管理问题和页面效果问题
- **技术栈**: Vue 3 + TypeScript + Pinia + TailwindCSS

---

## 🔍 当前问题分析

### 1. 状态管理问题

#### 问题 1.1：循环依赖
```typescript
// workouts.ts 中动态导入 plans store
const { usePlansStore } = await import('./plans')
const plansStore = usePlansStore()
```
- **原因**: `workoutsStore.addWorkout()` 需要调用 `plansStore` 更新计划
- **影响**: 代码难以维护，IDE 支持差，可能导致竞态条件

#### 问题 1.2：业务逻辑分散
- 计划更新逻辑在 `workouts.ts` 中
- 履约计算在 `plans.ts` 中
- 统计计算在 `Dashboard.vue` 中
- **影响**: 同一功能分散多处，修改困难

#### 问题 1.3：Store 职责不清
- `workoutsStore` 既管理运动记录，又处理计划更新
- `plansStore` 管理计划、预测、履约三个独立功能
- **影响**: Store 过于臃肿，难以测试

### 2. 组件问题

#### 问题 2.1：Dashboard 过于臃肿
- 253 行代码，混合了数据获取、统计计算、UI 控制
- 同时管理 WorkoutList、CalendarView、WorkoutPlanManager
- **影响**: 难以维护，复用性差

#### 问题 2.2：CalendarView 逻辑复杂
- 内置日历数据处理逻辑
- 混合了农历计算、运动记录、计划显示
- **影响**: 性能差，难以扩展

#### 问题 2.3：组件通信混乱
- 父组件通过 props 传递大量数据
- 子组件通过 emit 触发父组件逻辑
- **影响**: 组件耦合度高

### 3. 性能问题

#### 问题 3.1：重复计算
- `calendarDays` 每次访问都重新计算
- `stats` computed 在多个地方重复实现

#### 问题 3.2：数据获取冗余
- 每次月份切换都重新获取数据
- 没有缓存机制

### 4. 缺少的功能

- 全局错误处理
- 加载状态管理
- 离线支持
- 数据持久化

---

## 🎯 重构目标

### 核心原则
1. **单一职责**: 每个 Store、组件只做一件事
2. **单向数据流**: 数据从 Store 到组件单向流动
3. **关注分离**: 业务逻辑与 UI 分离
4. **可测试**: 核心逻辑独立于组件

### 预期效果
- ✅ 解决循环依赖问题
- ✅ 清晰的组件职责
- ✅ 良好的加载和错误状态
- ✅ 响应式数据流
- ✅ 可复用的组件

---

## 🏗️ 重构方案

### 1. 架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                        App.vue                                  │
│  (根组件，仅做 providers 注入和布局)                              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     composables/                                 │
│  ├── useAuth.ts          - 认证相关逻辑                         │
│  ├── useWorkouts.ts      - 运动记录业务逻辑                      │
│  ├── usePlans.ts         - 计划业务逻辑                          │
│  ├── useCalendar.ts      - 日历核心逻辑                          │
│  ├── useStats.ts         - 统计数据逻辑                          │
│  └── useLunar.ts         - 农历计算逻辑                          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                       stores/                                   │
│  ├── auth.ts             - 认证状态（轻量）                      │
│  ├── workouts.ts         - 运动记录状态                          │
│  ├── plans.ts            - 计划状态                              │
│  ├── restdays.ts         - 休息日状态                            │
│  ├── lunarMarkers.ts     - 农历标记状态                          │
│  └── ui.ts               - UI 状态（模态框、加载等）             │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     views/                                      │
│  ├── DashboardView.vue    - 主仪表板                            │
│  ├── CalendarView.vue     - 日历视图                            │
│  └── StatsView.vue        - 统计视图                            │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   components/                                   │
│  ├── workout/              - 运动相关组件                        │
│  ├── calendar/            - 日历相关组件                        │
│  ├── planning/            - 计划相关组件                        │
│  ├── stats/               - 统计相关组件                        │
│  ├── common/               - 通用组件                            │
│  └── ui/                   - 基础 UI 组件                        │
└─────────────────────────────────────────────────────────────────┘
```

### 2. Store 重构

#### 2.1 新增 stores/ui.ts - UI 状态管理
```typescript
// stores/ui.ts
interface UIState {
  isLoading: boolean
  globalError: string | null
  showWorkoutForm: boolean
  editingWorkout: Workout | null
  showPlanManager: boolean
  showRestDayModal: boolean
  showLunarMarkerModal: boolean
  showCalendarDetail: boolean
  selectedDate: string | null
}

export const useUIStore = defineStore('ui', () => {
  // 状态
  const isLoading = ref(false)
  const globalError = ref<string | null>(null)
  const showWorkoutForm = ref(false)
  const editingWorkout = ref<Workout | null>(null)
  const showPlanManager = ref(false)
  const showRestDayModal = ref(false)
  const showLunarMarkerModal = ref(false)
  const showCalendarDetail = ref(false)
  const selectedDate = ref<string | null>(null)

  // Actions
  function setLoading(loading: boolean) {
    isLoading.value = loading
  }

  function setError(error: string | null) {
    globalError.value = error
  }

  function openWorkoutForm(workout?: Workout) {
    editingWorkout.value = workout || null
    showWorkoutForm.value = true
  }

  function closeWorkoutForm() {
    showWorkoutForm.value = false
    editingWorkout.value = null
  }

  function selectDate(date: string) {
    selectedDate.value = date
    showCalendarDetail.value = true
  }

  return {
    isLoading,
    globalError,
    showWorkoutForm,
    editingWorkout,
    showPlanManager,
    showRestDayModal,
    showLunarMarkerModal,
    showCalendarDetail,
    selectedDate,
    setLoading,
    setError,
    openWorkoutForm,
    closeWorkoutForm,
    selectDate,
  }
})
```

#### 2.2 新增 stores/restdays.ts - 休息日状态
```typescript
// stores/restdays.ts
interface RestDaysState {
  restDays: RestDay[]
  isLoading: boolean
  error: string | null
}

export const useRestDaysStore = defineStore('restdays', () => {
  const restDays = ref<RestDay[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  async function fetchRestDays(start?: string, end?: string) {
    isLoading.value = true
    error.value = null
    try {
      restDays.value = await api.getRestDays(start, end)
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取休息日失败'
    } finally {
      isLoading.value = false
    }
  }

  async function addRestDay(restDay: CreateRestDayDto) {
    isLoading.value = true
    error.value = null
    try {
      const newRestDay = await api.createRestDay(restDay)
      restDays.value.push(newRestDay)
      return newRestDay
    } catch (e) {
      error.value = e instanceof Error ? e.message : '添加休息日失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  async function deleteRestDay(id: number) {
    isLoading.value = true
    error.value = null
    try {
      await api.deleteRestDay(id)
      restDays.value = restDays.value.filter(r => r.id !== id)
      return true
    } catch (e) {
      error.value = e instanceof Error ? e.message : '删除休息日失败'
      return false
    } finally {
      isLoading.value = false
    }
  }

  function isRestDay(date: string): boolean {
    const d = new Date(date)
    return restDays.value.some(rest => {
      if (rest.date === date) return true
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

  return {
    restDays,
    isLoading,
    error,
    fetchRestDays,
    addRestDay,
    deleteRestDay,
    isRestDay,
  }
})
```

#### 2.3 新增 stores/lunarMarkers.ts - 农历标记状态
```typescript
// stores/lunarMarkers.ts
interface LunarMarkersState {
  markers: LunarMarker[]
  lunarMarkerDates: Map<string, LunarMarker[]>
  isLoading: boolean
  error: string | null
}

export const useLunarMarkersStore = defineStore('lunarMarkers', () => {
  const markers = ref<LunarMarker[]>([])
  const lunarMarkerDates = ref<Map<string, LunarMarker[]>>(new Map())
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  async function fetchMarkers() {
    isLoading.value = true
    error.value = null
    try {
      markers.value = await api.getLunarMarkers()
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取农历标记失败'
    } finally {
      isLoading.value = false
    }
  }

  async function fetchMarkerDates(start: string, end: string) {
    try {
      const dates = await api.getLunarMarkerDates(start, end)
      const dateMap = new Map<string, LunarMarker[]>()
      dates.forEach(({ date, marker }) => {
        const existing = dateMap.get(date) || []
        dateMap.set(date, [...existing, marker])
      })
      lunarMarkerDates.value = dateMap
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取农历标记日期失败'
    }
  }

  function getMarkersForDate(date: string): LunarMarker[] {
    return lunarMarkerDates.value.get(date) || []
  }

  return {
    markers,
    lunarMarkerDates,
    isLoading,
    error,
    fetchMarkers,
    fetchMarkerDates,
    getMarkersForDate,
  }
})
```

#### 2.4 重构 stores/workouts.ts - 专注运动记录
```typescript
// stores/workouts.ts
interface WorkoutsState {
  workouts: Workout[]
  currentMonthWorkouts: Workout[]
  isLoading: boolean
  error: string | null
}

export const useWorkoutsStore = defineStore('workouts', () => {
  const workouts = ref<Workout[]>([])
  const currentMonthWorkouts = ref<Workout[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  // 缓存
  const workoutsByDate = computed(() => {
    const map = new Map<string, Workout[]>()
    currentMonthWorkouts.value.forEach(w => {
      const date = w.date.split('T')[0]
      const existing = map.get(date) || []
      map.set(date, [...existing, w])
    })
    return map
  })

  async function fetchWorkouts(params?: { start?: string; end?: string }) {
    isLoading.value = true
    error.value = null
    try {
      const data = await api.getWorkouts(params)
      workouts.value = data
      currentMonthWorkouts.value = data
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取运动记录失败'
    } finally {
      isLoading.value = false
    }
  }

  async function addWorkout(workout: CreateWorkoutDto): Promise<Workout | null> {
    isLoading.value = true
    error.value = null
    try {
      const newWorkout = await api.createWorkout(workout)
      workouts.value.unshift(newWorkout)
      currentMonthWorkouts.value.unshift(newWorkout)
      return newWorkout
    } catch (e) {
      error.value = e instanceof Error ? e.message : '添加运动记录失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  async function updateWorkout(id: number, data: UpdateWorkoutDto): Promise<Workout | null> {
    try {
      const updated = await api.updateWorkout(id, data)
      const index = workouts.value.findIndex(w => w.id === id)
      if (index !== -1) {
        workouts.value[index] = updated
        currentMonthWorkouts.value = currentMonthWorkouts.value.map(w =>
          w.id === id ? updated : w
        )
      }
      return updated
    } catch (e) {
      error.value = e instanceof Error ? e.message : '更新运动记录失败'
      return null
    }
  }

  async function deleteWorkout(id: number): Promise<boolean> {
    try {
      await api.deleteWorkout(id)
      workouts.value = workouts.value.filter(w => w.id !== id)
      currentMonthWorkouts.value = currentMonthWorkouts.value.filter(w => w.id !== id)
      return true
    } catch (e) {
      error.value = e instanceof Error ? e.message : '删除运动记录失败'
      return false
    }
  }

  return {
    workouts,
    currentMonthWorkouts,
    workoutsByDate,
    isLoading,
    error,
    fetchWorkouts,
    addWorkout,
    updateWorkout,
    deleteWorkout,
  }
})
```

#### 2.5 重构 stores/plans.ts - 专注计划管理
```typescript
// stores/plans.ts
interface PlansState {
  plans: WorkoutPlan[]
  plannedWorkouts: PlannedWorkout[]
  complianceRecords: ComplianceRecord[]
  isLoading: boolean
  error: string | null
}

export const usePlansStore = defineStore('plans', () => {
  const plans = ref<WorkoutPlan[]>([])
  const plannedWorkouts = ref<PlannedWorkout[]>([])
  const complianceRecords = ref<ComplianceRecord[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  const activePlans = computed(() => plans.value.filter(p => p.isActive))

  // 计划相关的计算逻辑
  function calculateNextPlannedDate(lastWorkoutDate: string, intervalDays: number): string {
    const last = new Date(lastWorkoutDate)
    last.setDate(last.getDate() + intervalDays)
    return last.toISOString().split('T')[0]
  }

  function checkCompliance(plannedDate: string, actualDate: string): 'ontime' | 'early' | 'late' {
    const diff = Math.floor(
      (new Date(actualDate).getTime() - new Date(plannedDate).getTime()) / (1000 * 60 * 60 * 24)
    )
    if (diff === 0) return 'ontime'
    if (diff < 0) return 'early'
    return 'late'
  }

  // API 调用
  async function fetchPlans() {
    isLoading.value = true
    error.value = null
    try {
      plans.value = await api.getPlans()
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取计划失败'
    } finally {
      isLoading.value = false
    }
  }

  async function fetchPlannedWorkouts(start?: string, end?: string) {
    isLoading.value = true
    error.value = null
    try {
      plannedWorkouts.value = await api.getPlannedWorkouts(start, end)
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取计划运动失败'
    } finally {
      isLoading.value = false
    }
  }

  async function createPlan(plan: CreatePlanDto): Promise<WorkoutPlan | null> {
    try {
      const newPlan = await api.createPlan(plan)
      plans.value.push(newPlan)
      return newPlan
    } catch (e) {
      error.value = e instanceof Error ? e.message : '创建计划失败'
      return null
    }
  }

  async function updatePlan(id: number, updates: Partial<WorkoutPlan>) {
    try {
      const updated = await api.updatePlan(id, updates)
      const index = plans.value.findIndex(p => p.id === id)
      if (index !== -1) {
        plans.value[index] = updated
      }
      return updated
    } catch (e) {
      error.value = e instanceof Error ? e.message : '更新计划失败'
      return null
    }
  }

  async function deletePlan(id: number) {
    try {
      await api.deletePlan(id)
      plans.value = plans.value.filter(p => p.id !== id)
      return true
    } catch (e) {
      error.value = e instanceof Error ? e.message : '删除计划失败'
      return false
    }
  }

  async function fetchComplianceRecords(planId?: number) {
    try {
      complianceRecords.value = await api.getComplianceRecords(planId)
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取履约记录失败'
    }
  }

  async function createComplianceRecord(record: CreateComplianceDto) {
    try {
      const newRecord = await api.createComplianceRecord(record)
      complianceRecords.value.unshift(newRecord)
      return newRecord
    } catch (e) {
      error.value = e instanceof Error ? e.message : '创建履约记录失败'
      return null
    }
  }

  // 统计计算
  function getPlanComplianceStats(planId: number) {
    const records = complianceRecords.value.filter(r => r.planId === planId)
    if (records.length === 0) {
      return { total: 0, ontime: 0, early: 0, late: 0, rate: 0 }
    }
    const ontime = records.filter(r => r.complianceType === 'ontime').length
    const early = records.filter(r => r.complianceType === 'early').length
    const late = records.filter(r => r.complianceType === 'late').length
    return {
      total: records.length,
      ontime,
      early,
      late,
      rate: Math.round((ontime + early) / records.length * 100),
    }
  }

  return {
    plans,
    plannedWorkouts,
    complianceRecords,
    isLoading,
    error,
    activePlans,
    calculateNextPlannedDate,
    checkCompliance,
    fetchPlans,
    fetchPlannedWorkouts,
    createPlan,
    updatePlan,
    deletePlan,
    fetchComplianceRecords,
    createComplianceRecord,
    getPlanComplianceStats,
  }
})
```

### 3. Composables 重构

#### 3.1 新增 composables/useWorkoutActions.ts - 运动操作
```typescript
// composables/useWorkoutActions.ts
export function useWorkoutActions() {
  const workoutsStore = useWorkoutsStore()
  const plansStore = usePlansStore()
  const uiStore = useUIStore()

  async function addWorkout(data: CreateWorkoutDto) {
    const workout = await workoutsStore.addWorkout(data)
    if (workout) {
      await handlePlanUpdate(workout)
      uiStore.closeWorkoutForm()
    }
  }

  async function handlePlanUpdate(workout: Workout) {
    const matchingPlan = plansStore.plans.find(
      p => p.workoutType === workout.type && p.isActive
    )

    if (matchingPlan && matchingPlan.nextPlannedDate) {
      const complianceType = plansStore.checkCompliance(
        matchingPlan.nextPlannedDate,
        workout.date
      )
      const daysDiff = Math.floor(
        (new Date(workout.date).getTime() - new Date(matchingPlan.nextPlannedDate).getTime()) /
          (1000 * 60 * 60 * 24)
      )

      await plansStore.createComplianceRecord({
        planId: matchingPlan.id,
        plannedDate: matchingPlan.nextPlannedDate,
        actualDate: workout.date,
        daysDiff,
        complianceType,
      })

      await plansStore.updatePlan(matchingPlan.id, {
        lastWorkoutDate: workout.date,
        nextPlannedDate: plansStore.calculateNextPlannedDate(
          workout.date,
          matchingPlan.intervalDays
        ),
      })

      await plansStore.fetchPlannedWorkouts()
    }
  }

  return {
    addWorkout,
    handlePlanUpdate,
  }
}
```

#### 3.2 新增 composables/useCalendar.ts - 日历逻辑
```typescript
// composables/useCalendar.ts
interface CalendarDay {
  date: number | null
  fullDate: string | null
  isCurrentMonth: boolean
  isToday: boolean
  isWeekend: boolean
  workouts: Workout[]
  plannedWorkouts: PlannedWorkout[]
  complianceType?: 'ontime' | 'early' | 'late'
  lunarDate: LunarDate | null
  lunarMarkers: LunarMarker[]
  isRestDay: boolean
}

export function useCalendar() {
  const currentDate = ref(new Date())
  const viewMode = ref<'month' | 'week'>('month')

  const currentYear = computed(() => currentDate.value.getFullYear())
  const currentMonth = computed(() => currentDate.value.getMonth() + 1)

  const calendarDays = computed<CalendarDay[]>(() => {
    const year = currentYear.value
    const month = currentMonth.value - 1
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const firstDayOfWeek = firstDay.getDay()

    const workoutsStore = useWorkoutsStore()
    const plansStore = usePlansStore()
    const restDaysStore = useRestDaysStore()
    const lunarMarkersStore = useLunarMarkersStore()

    // 构建日期索引
    const workoutsByDate = workoutsStore.workoutsByDate
    const plannedByDate = new Map<string, PlannedWorkout[]>()
    plansStore.plannedWorkouts.forEach(p => {
      const date = p.date.split('T')[0]
      const existing = plannedByDate.get(date) || []
      plannedByDate.set(date, [...existing, p])
    })

    const days: CalendarDay[] = []

    // 填充日历
    for (let i = 0; i < firstDayOfWeek; i++) {
      const prevDate = new Date(year, month, -firstDayOfWeek + i + 1)
      days.push(createDay(prevDate, false))
    }

    for (let day = 1; day <= lastDay.getDate(); day++) {
      const date = new Date(year, month, day)
      days.push(createDay(date, true))
    }

    const remaining = 42 - days.length
    for (let i = 1; i <= remaining; i++) {
      const nextDate = new Date(year, month + 1, i)
      days.push(createDay(nextDate, false))
    }

    return days
  })

  function createDay(date: Date, isCurrentMonth: boolean): CalendarDay {
    const dateStr = date.toISOString().split('T')[0]
    const workoutsStore = useWorkoutsStore()
    const plansStore = usePlansStore()
    const restDaysStore = useRestDaysStore()
    const lunarMarkersStore = useLunarMarkersStore()

    return {
      date: date.getDate(),
      fullDate: dateStr,
      isCurrentMonth,
      isToday: dateStr === new Date().toISOString().split('T')[0],
      isWeekend: date.getDay() === 0 || date.getDay() === 6,
      workouts: workoutsStore.workoutsByDate.get(dateStr) || [],
      plannedWorkouts: plannedByDate.get(dateStr) || [],
      complianceType: undefined,
      lunarDate: getLunarDate(date),
      lunarMarkers: lunarMarkersStore.getMarkersForDate(dateStr),
      isRestDay: restDaysStore.isRestDay(dateStr),
    }
  }

  function getLunarDate(date: Date): LunarDate | null {
    try {
      const solar = Solar.fromYmd(date.getFullYear(), date.getMonth() + 1, date.getDate())
      const lunar = solar.getLunar()
      return {
        year: lunar.getYear(),
        month: lunar.getMonth(),
        day: lunar.getDay(),
        monthCn: lunar.getMonthInChinese(),
        dayCn: lunar.getDayInChinese(),
        festival: lunar.getFestivals().join(' '),
        term: lunar.getJieQi() || undefined,
      }
    } catch {
      return null
    }
  }

  function prevMonth() {
    currentDate.value = new Date(currentYear.value, currentMonth.value - 2, 1)
  }

  function nextMonth() {
    currentDate.value = new Date(currentYear.value, currentMonth.value, 1)
  }

  function goToToday() {
    currentDate.value = new Date()
  }

  return {
    currentDate,
    viewMode,
    currentYear,
    currentMonth,
    calendarDays,
    prevMonth,
    nextMonth,
    goToToday,
  }
}
```

### 4. 组件重构

#### 4.1 重构 DashboardView.vue
```vue
<!-- views/DashboardView.vue -->
<script setup lang="ts">
import { onMounted } from 'vue'
import { useWorkoutsStore } from '@/stores/workouts'
import { usePlansStore } from '@/stores/plans'
import { useRestDaysStore } from '@/stores/restdays'
import { useLunarMarkersStore } from '@/stores/lunarMarkers'
import { useUIStore } from '@/stores/ui'
import WorkoutList from '@/components/workout/WorkoutList.vue'
import WorkoutForm from '@/components/workout/WorkoutForm.vue'
import CalendarView from '@/components/calendar/CalendarView.vue'
import WorkoutPlanManager from '@/components/planning/WorkoutPlanManager.vue'
import ComplianceStats from '@/components/planning/ComplianceStats.vue'
import CalendarDetailModal from '@/components/calendar/CalendarDetailModal.vue'

const workoutsStore = useWorkoutsStore()
const plansStore = usePlansStore()
const restDaysStore = useRestDaysStore()
const lunarMarkersStore = useLunarMarkersStore()
const uiStore = useUIStore()

onMounted(async () => {
  await Promise.all([
    workoutsStore.fetchWorkouts(),
    plansStore.fetchPlans(),
    restDaysStore.fetchRestDays(),
    lunarMarkersStore.fetchMarkers(),
  ])
  await Promise.all([
    plansStore.fetchPlannedWorkouts(),
    plansStore.fetchComplianceRecords(),
    lunarMarkersStore.fetchMarkerDates(
      new Date().toISOString().slice(0, 7) + '-01',
      new Date().toISOString().slice(0, 7) + '-31'
    ),
  ])
})
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <AppHeader />

    <main class="max-w-4xl mx-auto px-4 py-6">
      <!-- 统计卡片 -->
      <StatsCards v-if="!uiStore.showWorkoutForm" />

      <!-- 运动列表 -->
      <WorkoutList @add-new="uiStore.openWorkoutForm()" />

      <!-- 日历视图 -->
      <CalendarSection v-if="!uiStore.showWorkoutForm" />

      <!-- 计划管理 -->
      <WorkoutPlanManager v-if="!uiStore.showWorkoutForm" />

      <!-- 履约统计 -->
      <ComplianceStats v-if="!uiStore.showWorkoutForm" />
    </main>

    <!-- 模态框 -->
    <WorkoutForm
      v-if="uiStore.showWorkoutForm"
      :workout="uiStore.editingWorkout"
      @submit="handleFormSubmit"
      @cancel="uiStore.closeWorkoutForm()"
    />

    <CalendarDetailModal v-if="uiStore.showCalendarDetail" />
  </div>
</template>
```

#### 4.2 拆分为独立组件

##### 新增 components/stats/StatsCards.vue
```vue
<!-- components/stats/StatsCards.vue -->
<script setup lang="ts">
import { computed } from 'vue'
import { useWorkoutsStore } from '@/stores/workouts'
import { formatDuration, calculateCalories } from '@/utils/date'

const workoutsStore = useWorkoutsStore()

const stats = computed(() => {
  const thisMonth = workoutsStore.currentMonthWorkouts
  return {
    workouts: thisMonth.length,
    duration: thisMonth.reduce((sum, w) => sum + w.duration, 0),
    calories: thisMonth.reduce(
      (sum, w) => sum + (w.calories || calculateCalories(w.type, w.duration, w.intensity)),
      0
    ),
    activeDays: new Set(thisMonth.map(w => w.date.split('T')[0])).size,
  }
})
</script>

<template>
  <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
    <StatsCard
      icon="🏋️"
      :value="stats.workouts"
      label="本月运动"
    />
    <StatsCard
      icon="⏱️"
      :value="formatDuration(stats.duration)"
      label="总时长"
    />
    <StatsCard
      icon="🔥"
      :value="stats.calories"
      label="消耗热量"
    />
    <StatsCard
      icon="📅"
      :value="stats.activeDays"
      label="活跃天数"
    />
  </div>
</template>
```

##### 新增 components/calendar/CalendarSection.vue
```vue
<!-- components/calendar/CalendarSection.vue -->
<script setup lang="ts">
import { watch } from 'vue'
import { useCalendar } from '@/composables/useCalendar'
import { useWorkoutsStore } from '@/stores/workouts'
import { usePlansStore } from '@/stores/plans'

const { calendarDays, currentMonth, currentYear, prevMonth, nextMonth, goToToday } = useCalendar()
const workoutsStore = useWorkoutsStore()
const plansStore = usePlansStore()

function handleMonthChange() {
  const startDate = `${currentYear.value}-${String(currentMonth.value).padStart(2, '0')}-01`
  const endDate = `${currentYear.value}-${String(currentMonth.value).padStart(2, '0')}-31`
  workoutsStore.fetchWorkouts({ start: startDate, end: endDate })
  plansStore.fetchPlannedWorkouts(startDate, endDate)
}
</script>

<template>
  <CalendarView
    :days="calendarDays"
    :current-month="currentMonth"
    :current-year="currentYear"
    @prev="prevMonth"
    @next="nextMonth"
    @today="goToToday"
    @month-change="handleMonthChange"
  />
</template>
```

### 5. API 层优化

#### 5.1 新增 API 错误处理
```typescript
// services/api.error.ts
export class APIError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public code?: string
  ) {
    super(message)
    this.name = 'APIError'
  }
}

export function handleAPIError(error: unknown): never {
  if (error instanceof APIError) {
    throw error
  }
  if (error instanceof Error) {
    throw new APIError(error.message, 500)
  }
  throw new APIError('未知错误', 500)
}
```

#### 5.2 新增 API 请求缓存
```typescript
// services/api.cache.ts
const cache = new Map<string, { data: unknown; timestamp: number }>()
const CACHE_DURATION = 5 * 60 * 1000 // 5 分钟

export function getCached<T>(key: string): T | null {
  const cached = cache.get(key)
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data as T
  }
  return null
}

export function setCache(key: string, data: unknown) {
  cache.set(key, { data, timestamp: Date.now() })
}

export function invalidateCache(pattern: string) {
  for (const key of cache.keys()) {
    if (key.includes(pattern)) {
      cache.delete(key)
    }
  }
}
```

---

## 📁 新的目录结构

```
src/
├── api/                          # API 层
│   ├── client.ts                 # API 客户端
│   ├── error.ts                  # 错误处理
│   └── cache.ts                  # 缓存机制
│
├── composables/                  # 组合式函数
│   ├── useAuth.ts                # 认证逻辑
│   ├── useWorkouts.ts            # 运动记录逻辑
│   ├── usePlans.ts               # 计划逻辑
│   ├── useCalendar.ts            # 日历逻辑
│   ├── useStats.ts               # 统计逻辑
│   └── useLunar.ts              # 农历逻辑
│
├── stores/                       # Pinia 状态
│   ├── auth.ts                   # 认证状态
│   ├── workouts.ts               # 运动记录
│   ├── plans.ts                  # 计划
│   ├── restdays.ts               # 休息日
│   ├── lunarMarkers.ts           # 农历标记
│   └── ui.ts                     # UI 状态
│
├── views/                        # 页面视图
│   ├── DashboardView.vue        # 主仪表板
│   └── StatsView.vue             # 统计页面
│
├── components/
│   ├── workout/                  # 运动相关
│   │   ├── WorkoutList.vue
│   │   ├── WorkoutCard.vue
│   │   └── WorkoutForm.vue
│   │
│   ├── calendar/                 # 日历相关
│   │   ├── CalendarView.vue
│   │   ├── CalendarDay.vue
│   │   ├── CalendarSection.vue
│   │   ├── CalendarDetailModal.vue
│   │   └── LunarInfo.vue
│   │
│   ├── planning/                 # 计划相关
│   │   ├── WorkoutPlanManager.vue
│   │   ├── PlanCard.vue
│   │   └── ComplianceStats.vue
│   │
│   ├── stats/                    # 统计相关
│   │   ├── StatsCards.vue
│   │   ├── StatsCard.vue
│   │   └── TypeDistribution.vue
│   │
│   ├── common/                   # 通用组件
│   │   ├── AppHeader.vue
│   │   ├── LoadingSpinner.vue
│   │   └── ErrorMessage.vue
│   │
│   └── ui/                       # 基础 UI
│       ├── Button.vue
│       ├── Modal.vue
│       └── Toast.vue
│
├── utils/                        # 工具函数
│   ├── date.ts
│   ├── lunar.ts
│   └── formatters.ts
│
└── types/                        # 类型定义
    ├── api.ts
    └── components.ts
```

---

## 🗓️ 实施计划

### Phase 1: 基础设施重构 (1 周)

1. **创建 stores/ui.ts**
   - 集中管理 UI 状态
   - 移除 Dashboard 中的局部状态

2. **创建 stores/restdays.ts**
   - 独立管理休息日数据
   - 包含休息日判断逻辑

3. **创建 stores/lunarMarkers.ts**
   - 独立管理农历标记
   - 包含日期匹配逻辑

### Phase 2: 核心 Store 重构 (1 周)

1. **重构 stores/workouts.ts**
   - 移除与计划相关的逻辑
   - 专注于运动记录的增删改查
   - 添加计算缓存

2. **重构 stores/plans.ts**
   - 保持计划管理逻辑
   - 提取业务逻辑到 composables

3. **创建 composables/useWorkoutActions.ts**
   - 处理运动与计划的关联
   - 移除 workouts.ts 中的动态导入

### Phase 3: Composables 重构 (1 周)

1. **创建 useCalendar.ts**
   - 提取日历核心逻辑
   - 包含农历计算
   - 包含休息日判断

2. **创建 useStats.ts**
   - 提取统计计算逻辑
   - 统一数据来源

### Phase 4: 组件重构 (1 周)

1. **重构 DashboardView.vue**
   - 简化组件结构
   - 使用 composables

2. **拆分组件**
   - StatsCards.vue
   - CalendarSection.vue
   - CalendarDetailModal.vue

3. **优化 CalendarView.vue**
   - 接收计算好的数据
   - 简化渲染逻辑

### Phase 5: API 层优化 (3 天)

1. **添加错误处理**
2. **添加缓存机制**
3. **添加类型安全**

---

## ✅ 验收标准

### 功能验收
- [ ] 运动记录增删改查正常
- [ ] 计划创建、编辑、删除正常
- [ ] 日历显示正确（农历、计划、休息日）
- [ ] 履约统计正确
- [ ] 模态框显示正常

### 性能验收
- [ ] 无循环依赖警告
- [ ] TypeScript 类型检查通过
- [ ] 无重复计算
- [ ] 合理的缓存策略

### 代码质量验收
- [ ] Store 职责单一
- [ ] 组件可复用
- [ ] 清晰的目录结构
- [ ] 完善的类型定义

---

## ⚠️ 风险与应对

| 风险 | 影响 | 应对措施 |
|------|------|----------|
| 重构范围过大 | 可能引入新 bug | 分阶段实施，每阶段充分测试 |
| 兼容性问题 | 现有功能异常 | 保留旧代码作为备份 |
| 时间不足 | 功能不完整 | 优先完成核心功能 |

---

**文档版本**: v1.0  
**创建日期**: 2026-02-05  
**作者**: AI Assistant
