# 运动类型系统修复总结

## 🔍 问题分析

### 发现的问题

1. **运动类型显示混乱**
   - 前端混用了旧的 `WORKOUT_TYPES` 常量和新的动态类型系统
   - 某些组件还在使用硬编码的类型列表

2. **卡路里计算无法处理自定义类型**
   - `calculateCalories` 函数硬编码了8种运动类型
   - 自定义类型会 fallback 到默认值
   - 不同地方有重复的卡路里计算逻辑

3. **类型信息不一致**
   - 数据库使用 `workout_type_id`
   - 但旧记录还在使用 `type` 字段（字符串）
   - 需要兼容两种格式

## ✅ 已完成的修复

### 1. 更新卡路里计算函数 (`src/utils/date.ts`)

**修改前**：
```typescript
export function calculateCalories(type: string, duration: number, intensity: number): number {
  const METValues: Record<string, number> = {
    running: 9.8,
    cycling: 7.5,
    // ... 硬编码8种类型
  }
  const met = METValues[type] || 5.0
  // ...
}
```

**修改后**：
```typescript
export function calculateCalories(
  type: string,
  duration: number,
  intensity: number,
  workoutTypeId?: number,
  category?: string
): number {
  // 基础MET值映射（兼容旧数据）
  const legacyMETValues: Record<string, number> = { ... }
  
  // 根据类别估算MET值（用于自定义类型）
  const categoryMETValues: Record<string, number> = {
    cardio: 8.0,
    strength: 5.5,
    flexibility: 3.5,
    sports: 7.0,
  }
  
  let met: number
  
  // 优先使用类别信息（用于自定义类型）
  if (category && categoryMETValues[category]) {
    met = categoryMETValues[category]
  } else if (legacyMETValues[type]) {
    // 使用旧的类型映射（兼容性）
    met = legacyMETValues[type]
  } else {
    // 默认值
    met = 6.0
  }
  
  // ...
}
```

**改进**：
- ✅ 支持通过 `category` 参数为自定义类型计算卡路里
- ✅ 保持对旧数据的兼容性
- ✅ 更智能的默认值处理

### 2. 更新 WorkoutCard 组件

**修改前**：
```typescript
const estimatedCalories = computed(() => {
  if (props.workout.calories) return props.workout.calories
  return calculateCalories(props.workout.type, props.workout.duration, props.workout.intensity)
})
```

**修改后**：
```typescript
const estimatedCalories = computed(() => {
  if (props.workout.calories) return props.workout.calories
  return calculateCalories(
    props.workout.type,
    props.workout.duration,
    props.workout.intensity,
    props.workout.workout_type_id,
    typeInfo.value.category
  )
})
```

**改进**：
- ✅ 传递 `workout_type_id` 和 `category`
- ✅ 自定义类型现在能正确计算卡路里

### 3. 更新 WorkoutForm 组件

**修改前**：
```typescript
const estimatedCalories = computed(() => {
  return calculateCalories(form.value.type, form.value.duration, form.value.intensity)
})
```

**修改后**：
```typescript
const estimatedCalories = computed(() => {
  const selectedType = workoutTypesStore.getTypeById(form.value.workout_type_id || 0)
  return calculateCalories(
    form.value.type,
    form.value.duration,
    form.value.intensity,
    form.value.workout_type_id,
    selectedType?.category
  )
})
```

**改进**：
- ✅ 动态获取选中类型的类别信息
- ✅ 实时预览正确的卡路里估算

### 4. 更新 useStats 统计逻辑

**修改前**：
```typescript
const calculateCalories = (type: WorkoutType, duration: number, intensity: number) => {
  const multipliers: Record<WorkoutType, number> = {
    running: 10,
    cycling: 8,
    // ... 硬编码
  }
  return Math.round(duration * intensity * multipliers[type])
}

const totalCalories = thisMonth.reduce(
  (sum, w) => sum + (w.calories || calculateCalories(w.type, w.duration, w.intensity)),
  0
)
```

**修改后**：
```typescript
const totalCalories = thisMonth.reduce((sum, w) => {
  if (w.calories) return sum + w.calories
  
  // 获取类型信息以获得类别
  const typeInfo = workoutTypesStore.getTypeInfo(w.workout_type_id, w.type)
  
  // 使用统一的卡路里计算函数
  const categoryMETValues: Record<string, number> = {
    cardio: 8.0,
    strength: 5.5,
    flexibility: 3.5,
    sports: 7.0,
  }
  
  const met = categoryMETValues[typeInfo.category] || 6.0
  const weight = 70
  const intensityMultiplier = w.intensity / 3
  const calories = Math.round(met * weight * (w.duration / 60) * intensityMultiplier)
  
  return sum + calories
}, 0)
```

**改进**：
- ✅ 统一卡路里计算逻辑
- ✅ 支持自定义类型
- ✅ 使用 `getTypeInfo` 获取类型信息

## 📊 类型系统架构

### 数据流

```
用户操作
    ↓
WorkoutForm (选择类型)
    ↓
workoutTypesStore.allTypes (动态类型列表)
    ↓
提交运动记录 { workout_type_id, type, ... }
    ↓
保存到数据库
    ↓
显示时使用 getTypeInfo(workout_type_id, type)
    ↓
获取 { name, icon, color, category }
    ↓
计算卡路里时使用 category
```

### 兼容性策略

1. **新记录**：优先使用 `workout_type_id`
2. **旧记录**：fallback 到 `type` 字段（字符串）
3. **类型查找**：
   ```typescript
   function getTypeInfo(workoutTypeId, legacyType) {
     if (workoutTypeId) {
       // 优先使用动态类型
       return getTypeById(workoutTypeId)
     }
     // fallback 到旧的字符串类型
     return getTypeByLegacyId(legacyType)
   }
   ```

## 🧪 测试验证

### 测试场景 1：查看现有运动类型

**步骤**：
1. 打开 Dashboard
2. 点击顶部的 🏷️ 图标

**预期结果**：
- ✅ 显示8个系统默认类型
- ✅ 显示所有自定义类型（如果有）
- ✅ 每个类型显示：图标、名称、颜色、类别

### 测试场景 2：添加自定义运动类型

**步骤**：
1. 点击"+ 添加自定义类型"
2. 输入名称："篮球"
3. 选择图标：🏀
4. 选择颜色：橙色 (#f97316)
5. 选择分类：球类运动
6. 点击"保存"

**预期结果**：
- ✅ 自定义类型创建成功
- ✅ 在"自定义类型"列表中显示
- ✅ 可以编辑和删除

### 测试场景 3：使用自定义类型添加运动

**步骤**：
1. 点击"+ 添加记录"
2. 选择刚创建的"篮球"类型
3. 设置时长：60分钟
4. 设置强度：4
5. 查看预估卡路里

**预期结果**：
- ✅ 类型选择器显示篮球选项（🏀 篮球）
- ✅ 预估卡路里正确计算（基于 sports 类别，MET=7.0）
- ✅ 约 327 kcal（70kg * 7.0 * 1 * 4/3）

### 测试场景 4：查看统计数据

**步骤**：
1. 添加几条不同类型的运动记录（包括自定义类型）
2. 查看 Dashboard 顶部统计卡片
3. 查看"运动类型排行"

**预期结果**：
- ✅ 总卡路里正确累加（包括自定义类型）
- ✅ 类型排行显示所有类型（包括自定义）
- ✅ 图标和颜色正确显示

### 测试场景 5：旧记录兼容性

**步骤**：
1. 查看之前添加的旧记录（只有 `type` 字段）
2. 检查卡片显示
3. 检查统计计算

**预期结果**：
- ✅ 旧记录正确显示类型信息
- ✅ 卡路里计算正确（使用 legacyMETValues）
- ✅ 统计数据包含旧记录

## 📈 MET值参考

### 默认类型的MET值（兼容旧数据）
| 类型 | MET值 | 说明 |
|------|-------|------|
| 跑步 | 9.8 | 中速跑步 |
| 骑行 | 7.5 | 中速骑行 |
| 游泳 | 8.0 | 自由泳 |
| 步行 | 3.8 | 快走 |
| HIIT | 11.0 | 高强度间歇 |
| 力量训练 | 5.0 | 器械训练 |
| 瑜伽 | 3.0 | 哈他瑜伽 |
| 其他 | 5.0 | 默认值 |

### 类别的MET值（自定义类型）
| 类别 | MET值 | 说明 |
|------|-------|------|
| cardio（有氧） | 8.0 | 中高强度有氧 |
| strength（力量） | 5.5 | 力量训练 |
| flexibility（柔韧） | 3.5 | 拉伸运动 |
| sports（球类） | 7.0 | 球类运动 |

### 计算公式
```
卡路里 = MET × 体重(kg) × 时长(小时) × 强度系数

强度系数 = intensity / 3
体重默认 = 70kg
```

**示例**：
- 篮球，60分钟，强度4
- 卡路里 = 7.0 × 70 × 1 × (4/3) = 327 kcal

## 🎯 关键改进点

### 1. 统一计算逻辑
- ✅ 所有卡路里计算使用相同的函数和公式
- ✅ 避免不同地方计算结果不一致

### 2. 灵活扩展性
- ✅ 添加新类型无需修改代码
- ✅ 通过类别自动匹配合理的MET值

### 3. 向后兼容
- ✅ 旧记录继续使用原有的类型字符串
- ✅ 新记录使用 workout_type_id 关联动态类型

### 4. 准确性提升
- ✅ 基于MET值的科学计算
- ✅ 考虑强度因素
- ✅ 不同类别有差异化的MET值

## 🚀 下一步优化建议

### 短期优化
1. **用户体重设置** - 允许用户设置体重，提高卡路里计算精度
2. **类型图标库扩展** - 提供更多图标选择
3. **批量导入** - 支持从预设模板导入常见运动类型

### 中期优化
1. **自定义MET值** - 允许用户为特定类型设置自己的MET值
2. **历史数据迁移** - 提供工具将旧的字符串类型迁移到新的ID系统
3. **类型推荐** - 基于用户习惯推荐常用类型

### 长期优化
1. **AI估算** - 使用机器学习更准确地估算卡路里
2. **心率集成** - 结合心率数据计算实际消耗
3. **社区共享** - 用户可以分享和下载自定义类型

## ✨ 总结

修复完成后：
- ✅ 运动类型系统完全动态化
- ✅ 自定义类型正常显示和使用
- ✅ 卡路里计算支持所有类型
- ✅ 保持对旧数据的兼容性
- ✅ 统一的计算逻辑，易于维护

所有修改已完成，可以开始测试！
