-- 性能优化索引迁移
-- 创建时间: 2026-02-05
-- 用途: 加速常用查询,减少 D1 数据库负载

-- 1. workouts 表索引
-- 最常用的查询: 按用户+日期范围查询
CREATE INDEX IF NOT EXISTS idx_workouts_user_date 
ON workouts(user_id, date DESC);

-- 按类型查询
CREATE INDEX IF NOT EXISTS idx_workouts_type 
ON workouts(type);

-- 按workout_type_id查询
CREATE INDEX IF NOT EXISTS idx_workouts_type_id 
ON workouts(workout_type_id);

-- 联合索引: 用户+类型+日期(覆盖最常见的查询)
CREATE INDEX IF NOT EXISTS idx_workouts_user_type_date 
ON workouts(user_id, type, date DESC);

-- 2. workout_types 表索引
CREATE INDEX IF NOT EXISTS idx_workout_types_user 
ON workout_types(user_id);

CREATE INDEX IF NOT EXISTS idx_workout_types_sort 
ON workout_types(user_id, sort_order);

-- 3. workout_plans 表索引
CREATE INDEX IF NOT EXISTS idx_plans_user 
ON workout_plans(user_id);

CREATE INDEX IF NOT EXISTS idx_plans_active 
ON workout_plans(user_id, is_active);

CREATE INDEX IF NOT EXISTS idx_plans_dates 
ON workout_plans(user_id, next_planned_date);

-- 4. rest_days 表索引
CREATE INDEX IF NOT EXISTS idx_rest_days_user 
ON rest_days(user_id);

CREATE INDEX IF NOT EXISTS idx_rest_days_date 
ON rest_days(user_id, date);

-- 5. lunar_markers 表索引
CREATE INDEX IF NOT EXISTS idx_lunar_markers_user 
ON lunar_markers(user_id);

CREATE INDEX IF NOT EXISTS idx_lunar_markers_date 
ON lunar_markers(lunar_month, lunar_day);

-- 6. compliance_records 表索引(如果存在)
CREATE INDEX IF NOT EXISTS idx_compliance_user 
ON compliance_records(user_id);

CREATE INDEX IF NOT EXISTS idx_compliance_date 
ON compliance_records(user_id, planned_date DESC);

-- 验证索引创建
-- 可以通过以下命令查看:
-- SELECT name, tbl_name, sql FROM sqlite_master WHERE type='index';
