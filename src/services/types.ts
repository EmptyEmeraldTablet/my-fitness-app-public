export type WorkoutType = 'running' | 'cycling' | 'swimming' | 'strength' | 'yoga' | 'hiit' | 'walking' | 'other'

export interface Workout {
  id: number
  date: string
  type: WorkoutType
  workout_type_id?: number
  duration: number
  intensity: 1 | 2 | 3 | 4 | 5
  calories?: number
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface CreateWorkoutDto {
  date: string
  type: WorkoutType
  workout_type_id?: number
  duration: number
  intensity: 1 | 2 | 3 | 4 | 5
  calories?: number
  notes?: string
}

export interface UpdateWorkoutDto extends Partial<CreateWorkoutDto> {}

export interface WorkoutTypeDefinition {
  id: WorkoutType
  name: string
  icon: string
  color: string
  category: 'cardio' | 'strength' | 'flexibility' | 'sports'
}

export interface WorkoutStats {
  totalWorkouts: number
  totalDuration: number
  totalCalories: number
  averageIntensity: number
  weeklyStats: WeeklyStats[]
  monthlyStats: MonthlyStats[]
}

export interface WeeklyStats {
  week: string
  workouts: number
  duration: number
  calories: number
}

export interface MonthlyStats {
  month: string
  workouts: number
  duration: number
  calories: number
}

export interface DateRange {
  start: string
  end: string
}

export interface LunarDate {
  year: number
  month: number
  day: number
  monthCn: string
  dayCn: string
  festival?: string
  term?: string
}

export interface CalendarDay {
  date: number | null
  fullDate: string | null
  year: number
  month: number
  dayOfWeek: number
  isCurrentMonth: boolean
  isToday: boolean
  isWeekend: boolean
  workouts: Workout[]
  totalDuration: number
  workoutCount: number
  lunarDate: LunarDate | null
}

export interface WorkoutPlan {
  id: number
  workoutType: WorkoutType
  intervalDays: number
  lastWorkoutDate?: string
  nextPlannedDate?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface CreatePlanDto {
  workoutType: WorkoutType
  intervalDays: number
  lastWorkoutDate?: string
  nextPlannedDate?: string
  isActive?: boolean
}

export interface PlannedWorkout {
  id?: number
  date: string
  workoutType: WorkoutType
  planId: number
  intervalDays?: number
  status: 'pending' | 'completed' | 'skipped'
  completedDate?: string
  complianceType?: 'ontime' | 'early' | 'late'
}

export interface ComplianceRecord {
  id: number
  planId: number
  plannedDate: string
  actualDate: string
  daysDiff: number
  complianceType: 'ontime' | 'early' | 'late'
  createdAt: string
}

export interface CreateComplianceDto {
  planId: number
  plannedDate: string
  actualDate: string
  daysDiff: number
  complianceType: 'ontime' | 'early' | 'late'
}

export interface RestDay {
  id: number
  date: string
  reason: string
  category: 'work' | 'personal' | 'health' | 'travel' | 'other'
  isRecurring: boolean
  recurringPattern?: {
    type: 'weekly' | 'monthly'
    value: number
  }
  createdAt: string
}

export interface CreateRestDayDto {
  date: string
  reason: string
  category: 'work' | 'personal' | 'health' | 'travel' | 'other'
  isRecurring?: boolean
  recurringPattern?: {
    type: 'weekly' | 'monthly'
    value: number
  }
}

export interface LunarMarker {
  id: number
  type: 'monthly' | 'yearly' | 'once'
  lunarMonth?: number
  lunarDay: number
  label: string
  color: string
  icon?: string
  isActive: boolean
  createdAt: string
}

export interface CreateLunarMarkerDto {
  type: 'monthly' | 'yearly' | 'once'
  lunarMonth?: number
  lunarDay: number
  label: string
  color: string
  icon?: string
  isActive?: boolean
}

export interface LunarMarker {
  id: number
  type: 'monthly' | 'yearly' | 'once'
  lunarMonth?: number
  lunarDay: number
  label: string
  color: string
  icon?: string
  isActive: boolean
  createdAt: string
}

export interface AuthResponse {
  success: boolean
  token?: string
  message?: string
}

export const WORKOUT_TYPES: WorkoutTypeDefinition[] = [
  { id: 'running', name: '跑步', icon: '🏃', color: '#ef4444', category: 'cardio' },
  { id: 'cycling', name: '骑行', icon: '🚴', color: '#3b82f6', category: 'cardio' },
  { id: 'swimming', name: '游泳', icon: '🏊', color: '#06b6d4', category: 'cardio' },
  { id: 'walking', name: '步行', icon: '🚶', color: '#22c55e', category: 'cardio' },
  { id: 'hiit', name: 'HIIT', icon: '💥', color: '#f97316', category: 'cardio' },
  { id: 'strength', name: '力量训练', icon: '🏋️', color: '#8b5cf6', category: 'strength' },
  { id: 'yoga', name: '瑜伽', icon: '🧘', color: '#ec4899', category: 'flexibility' },
  { id: 'other', name: '其他', icon: '⚡', color: '#6b7280', category: 'sports' },
]

export interface WorkoutTypeItem {
  id: number
  name: string
  icon: string
  color: string
  category: string
  is_custom: 0 | 1
  sort_order: number
  user_id: string
  created_at: string
  updated_at: string
}

export interface CreateWorkoutTypeDto {
  name: string
  icon: string
  color: string
  category: string
  sort_order?: number
}

export interface UpdateWorkoutTypeDto extends Partial<CreateWorkoutTypeDto> {}
