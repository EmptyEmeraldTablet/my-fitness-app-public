# 🔧 数据库修复指南

## 问题说明

如果你在 2026年2月5日之前已经部署了应用，数据库可能缺少某些表。本指南将帮助你修复。

## 🔍 检查是否需要修复

运行以下命令检查数据库表：

```bash
npx wrangler d1 execute fitness-db --remote --command "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
```

**应该包含的表**：
- ✅ workouts
- ✅ workout_types
- ✅ workout_plans
- ✅ compliance_records
- ✅ rest_days
- ✅ lunar_markers

如果缺少任何表，请继续下面的修复步骤。

## 🚑 修复方法一：重新应用迁移（推荐）

这是最安全的方法，会检查并创建缺失的表：

```bash
# 应用迁移（会自动跳过已存在的表）
npx wrangler d1 migrations apply fitness-db --remote
```

迁移脚本使用 `CREATE TABLE IF NOT EXISTS`，不会影响现有数据。

## 🚑 修复方法二：手动创建缺失的表

如果方法一失败，可以手动执行 SQL：

### 1. 检查缺失哪些表

```bash
# 检查 workout_types 表
npx wrangler d1 execute fitness-db --remote --command "SELECT COUNT(*) FROM workout_types"

# 检查 workout_plans 表
npx wrangler d1 execute fitness-db --remote --command "SELECT COUNT(*) FROM workout_plans"

# 检查 compliance_records 表
npx wrangler d1 execute fitness-db --remote --command "SELECT COUNT(*) FROM compliance_records"

# 检查 rest_days 表
npx wrangler d1 execute fitness-db --remote --command "SELECT COUNT(*) FROM rest_days"

# 检查 lunar_markers 表
npx wrangler d1 execute fitness-db --remote --command "SELECT COUNT(*) FROM lunar_markers"
```

### 2. 创建缺失的表

如果某个表不存在，执行对应的创建语句：

**创建 workout_types 表：**
```bash
npx wrangler d1 execute fitness-db --remote --file server/db/migrations/0001_initial_schema.sql
```

或逐个创建：

```bash
# workout_types
npx wrangler d1 execute fitness-db --remote --command "
CREATE TABLE IF NOT EXISTS workout_types (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT '⚡',
  color TEXT NOT NULL DEFAULT '#6b7280',
  category TEXT NOT NULL DEFAULT 'sports',
  is_custom INTEGER DEFAULT 0,
  sort_order INTEGER DEFAULT 0,
  user_id TEXT NOT NULL DEFAULT 'single_user',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
"
```

### 3. 插入默认运动类型

```bash
npx wrangler d1 execute fitness-db --remote --command "
INSERT INTO workout_types (name, icon, color, category, is_custom, sort_order, user_id) 
SELECT '跑步', '🏃', '#ef4444', 'cardio', 0, 1, 'single_user'
WHERE NOT EXISTS (SELECT 1 FROM workout_types WHERE name='跑步' AND is_custom=0);

INSERT INTO workout_types (name, icon, color, category, is_custom, sort_order, user_id)
SELECT '骑行', '🚴', '#3b82f6', 'cardio', 0, 2, 'single_user'
WHERE NOT EXISTS (SELECT 1 FROM workout_types WHERE name='骑行' AND is_custom=0);

INSERT INTO workout_types (name, icon, color, category, is_custom, sort_order, user_id)
SELECT '游泳', '🏊', '#06b6d4', 'cardio', 0, 3, 'single_user'
WHERE NOT EXISTS (SELECT 1 FROM workout_types WHERE name='游泳' AND is_custom=0);

INSERT INTO workout_types (name, icon, color, category, is_custom, sort_order, user_id)
SELECT '步行', '🚶', '#22c55e', 'cardio', 0, 4, 'single_user'
WHERE NOT EXISTS (SELECT 1 FROM workout_types WHERE name='步行' AND is_custom=0);

INSERT INTO workout_types (name, icon, color, category, is_custom, sort_order, user_id)
SELECT 'HIIT', '💥', '#f97316', 'cardio', 0, 5, 'single_user'
WHERE NOT EXISTS (SELECT 1 FROM workout_types WHERE name='HIIT' AND is_custom=0);

INSERT INTO workout_types (name, icon, color, category, is_custom, sort_order, user_id)
SELECT '力量训练', '🏋️', '#8b5cf6', 'strength', 0, 6, 'single_user'
WHERE NOT EXISTS (SELECT 1 FROM workout_types WHERE name='力量训练' AND is_custom=0);

INSERT INTO workout_types (name, icon, color, category, is_custom, sort_order, user_id)
SELECT '瑜伽', '🧘', '#ec4899', 'flexibility', 0, 7, 'single_user'
WHERE NOT EXISTS (SELECT 1 FROM workout_types WHERE name='瑜伽' AND is_custom=0);

INSERT INTO workout_types (name, icon, color, category, is_custom, sort_order, user_id)
SELECT '其他', '⚡', '#6b7280', 'sports', 0, 8, 'single_user'
WHERE NOT EXISTS (SELECT 1 FROM workout_types WHERE name='其他' AND is_custom=0);
"
```

### 4. 更新 workouts 表（如果缺少新字段）

```bash
# 添加 workout_type_id 字段
npx wrangler d1 execute fitness-db --remote --command "
ALTER TABLE workouts ADD COLUMN workout_type_id INTEGER;
"

# 添加 distance 字段
npx wrangler d1 execute fitness-db --remote --command "
ALTER TABLE workouts ADD COLUMN distance REAL;
"

# 添加 location 字段
npx wrangler d1 execute fitness-db --remote --command "
ALTER TABLE workouts ADD COLUMN location TEXT;
"
```

注意：如果字段已存在，会返回错误，这是正常的。

## ✅ 验证修复

执行以下命令验证所有表都已创建：

```bash
# 查看所有表
npx wrangler d1 execute fitness-db --remote --command "
SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;
"

# 检查 workout_types 是否有数据
npx wrangler d1 execute fitness-db --remote --command "
SELECT COUNT(*) as count FROM workout_types;
"
```

应该显示至少 8 条记录（默认运动类型）。

## 🔄 重新部署

修复完成后，重新部署应用：

```bash
npm run deploy
```

## 📊 数据迁移（如有需要）

如果你的旧记录没有 `workout_type_id`，可以根据 `type` 字段迁移：

```bash
npx wrangler d1 execute fitness-db --remote --command "
UPDATE workouts SET workout_type_id = (
  CASE type
    WHEN 'running' THEN 1
    WHEN 'cycling' THEN 2
    WHEN 'swimming' THEN 3
    WHEN 'walking' THEN 4
    WHEN 'hiit' THEN 5
    WHEN 'strength' THEN 6
    WHEN 'yoga' THEN 7
    ELSE 8
  END
)
WHERE workout_type_id IS NULL;
"
```

## ⚠️ 故障排查

### 问题：迁移失败

**症状**：`wrangler d1 migrations apply` 报错

**解决**：
1. 检查 `server/db/migrations/` 目录下是否有 `0001_initial_schema.sql`
2. 确认数据库 ID 在 `wrangler.jsonc` 中配置正确
3. 尝试手动执行 SQL（方法二）

### 问题：表已存在但数据为空

**症状**：运动类型管理页面显示空

**解决**：
执行步骤 3 插入默认运动类型

### 问题：ALTER TABLE 失败

**症状**：添加字段时报错 "duplicate column name"

**解决**：
这是正常的，说明字段已存在，可以忽略。

## 💡 预防措施

为避免将来出现类似问题：

1. **定期备份数据库**
   ```bash
   npx wrangler d1 export fitness-db --remote --output backup_$(date +%Y%m%d).sql
   ```

2. **部署前检查迁移状态**
   ```bash
   npx wrangler d1 migrations list fitness-db
   ```

3. **使用迁移而非手动建表**
   - 所有表结构变更都应通过迁移文件
   - 不要在 handler 中使用 `ensureTableExists`（已修复）

---

## 📞 需要帮助？

如果遇到问题，请：
1. 查看 [GitHub Issues](https://github.com/EmptyEmeraldTablet/my-fitness-app-public/issues)
2. 在 [Discussions](https://github.com/EmptyEmeraldTablet/my-fitness-app-public/discussions) 提问
3. 提供错误日志以便诊断

---

修复完成后，你的应用将拥有完整的数据库表结构！🎉
