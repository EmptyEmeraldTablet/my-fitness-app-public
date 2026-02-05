-- Complete Database Schema for Fitness Tracking Application
-- This file documents the full database structure
-- For migrations, see: migrations/0001_initial_schema.sql

-- Table: workouts
-- Stores individual workout records
CREATE TABLE IF NOT EXISTS workouts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  type TEXT NOT NULL,
  workout_type_id INTEGER,
  duration INTEGER NOT NULL,
  intensity INTEGER NOT NULL CHECK(intensity >= 1 AND intensity <= 5),
  distance REAL,
  location TEXT,
  calories INTEGER,
  notes TEXT,
  user_id TEXT NOT NULL DEFAULT 'single_user',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_workouts_date ON workouts(date);
CREATE INDEX IF NOT EXISTS idx_workouts_user ON workouts(user_id);
CREATE INDEX IF NOT EXISTS idx_workouts_type ON workouts(type);
CREATE INDEX IF NOT EXISTS idx_workouts_type_id ON workouts(workout_type_id);

-- Table: workout_types
-- Stores workout types (both system default and custom)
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

CREATE INDEX IF NOT EXISTS idx_workout_types_user ON workout_types(user_id);
CREATE INDEX IF NOT EXISTS idx_workout_types_custom ON workout_types(is_custom);

-- Table: workout_plans
-- Stores periodic workout plans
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

CREATE INDEX IF NOT EXISTS idx_workout_plans_user ON workout_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_workout_plans_active ON workout_plans(is_active);

-- Table: compliance_records
-- Tracks plan execution compliance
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

CREATE INDEX IF NOT EXISTS idx_compliance_plan ON compliance_records(plan_id);
CREATE INDEX IF NOT EXISTS idx_compliance_date ON compliance_records(planned_date);

-- Table: rest_days
-- Stores rest days and reasons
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

CREATE INDEX IF NOT EXISTS idx_rest_days_date ON rest_days(date);
CREATE INDEX IF NOT EXISTS idx_rest_days_user ON rest_days(user_id);

-- Table: lunar_markers
-- Stores custom markers for lunar calendar dates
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

CREATE INDEX IF NOT EXISTS idx_lunar_markers_date ON lunar_markers(lunar_month, lunar_day);
CREATE INDEX IF NOT EXISTS idx_lunar_markers_user ON lunar_markers(user_id);

-- Default workout types (inserted by migration)
-- See: migrations/0001_initial_schema.sql
