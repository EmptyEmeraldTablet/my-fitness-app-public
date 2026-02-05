import type { Workout, CreateWorkoutDto, UpdateWorkoutDto, WorkoutStats, DateRange, AuthResponse, WorkoutPlan, PlannedWorkout, ComplianceRecord, RestDay, CreateRestDayDto, LunarMarker, CreateLunarMarkerDto, WorkoutTypeItem, CreateWorkoutTypeDto, UpdateWorkoutTypeDto } from './types'

class ApiService {
  private baseUrl = '/api'

  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('auth_token')
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    return headers
  }

  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        ...this.getAuthHeaders(),
        ...options?.headers,
      },
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }))
      throw new Error(error.message || `API Error: ${response.status}`)
    }

    // 处理空响应（如 DELETE 请求返回 204）
    const contentLength = response.headers.get('content-length')
    if (contentLength === '0' || response.status === 204) {
      return undefined as T
    }

    // 检查内容类型是否为 JSON
    const contentType = response.headers.get('content-type')
    if (contentType?.includes('application/json')) {
      return response.json()
    }

    // 尝试解析 JSON，如果失败则返回 undefined
    const text = await response.text()
    if (!text) {
      return undefined as T
    }
    
    try {
      return JSON.parse(text)
    } catch {
      return undefined as T
    }
  }

  async login(password: string, rememberMe: boolean): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ password, rememberMe }),
    })
  }

  async logout(): Promise<void> {
    await this.request('/auth/logout', { method: 'POST' })
  }

  async checkAuth(): Promise<{ authenticated: boolean }> {
    return this.request('/auth/check')
  }

  async getWorkouts(params?: { start?: string; end?: string; type?: string }): Promise<Workout[]> {
    const searchParams = new URLSearchParams()
    if (params?.start) searchParams.set('start', params.start)
    if (params?.end) searchParams.set('end', params.end)
    if (params?.type) searchParams.set('type', params.type)
    
    const query = searchParams.toString()
    return this.request<Workout[]>(`/workouts${query ? `?${query}` : ''}`)
  }

  async getWorkout(id: number): Promise<Workout> {
    return this.request<Workout>(`/workouts/${id}`)
  }

  async createWorkout(workout: CreateWorkoutDto): Promise<Workout> {
    return this.request<Workout>('/workouts', {
      method: 'POST',
      body: JSON.stringify(workout),
    })
  }

  async updateWorkout(id: number, workout: UpdateWorkoutDto): Promise<Workout> {
    return this.request<Workout>(`/workouts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(workout),
    })
  }

  async deleteWorkout(id: number): Promise<void> {
    await this.request(`/workouts/${id}`, { method: 'DELETE' })
  }

  async getStats(dateRange: DateRange): Promise<WorkoutStats> {
    return this.request<WorkoutStats>('/stats', {
      method: 'POST',
      body: JSON.stringify(dateRange),
    })
  }

  async getPlans(): Promise<WorkoutPlan[]> {
    return this.request<WorkoutPlan[]>('/plans')
  }

  async createPlan(plan: Omit<WorkoutPlan, 'id' | 'createdAt' | 'updatedAt'>): Promise<WorkoutPlan> {
    return this.request<WorkoutPlan>('/plans', {
      method: 'POST',
      body: JSON.stringify(plan),
    })
  }

  async updatePlan(id: number, plan: Partial<WorkoutPlan>): Promise<WorkoutPlan> {
    return this.request<WorkoutPlan>(`/plans/${id}`, {
      method: 'PUT',
      body: JSON.stringify(plan),
    })
  }

  async deletePlan(id: number): Promise<void> {
    await this.request(`/plans/${id}`, { method: 'DELETE' })
  }

  async getPlannedWorkouts(start?: string, end?: string): Promise<PlannedWorkout[]> {
    const searchParams = new URLSearchParams()
    if (start) searchParams.set('start', start)
    if (end) searchParams.set('end', end)
    const query = searchParams.toString()
    return this.request<PlannedWorkout[]>(`/plans/predicted${query ? `?${query}` : ''}`)
  }

  async getComplianceRecords(planId?: number): Promise<ComplianceRecord[]> {
    const searchParams = new URLSearchParams()
    if (planId) searchParams.set('planId', planId.toString())
    const query = searchParams.toString()
    return this.request<ComplianceRecord[]>(`/compliance${query ? `?${query}` : ''}`)
  }

  async createComplianceRecord(record: {
    planId: number
    plannedDate: string
    actualDate: string
    daysDiff: number
    complianceType: 'ontime' | 'early' | 'late'
  }): Promise<ComplianceRecord> {
    return this.request<ComplianceRecord>('/compliance', {
      method: 'POST',
      body: JSON.stringify(record),
    })
  }

  async getRestDays(start?: string, end?: string): Promise<RestDay[]> {
    const searchParams = new URLSearchParams()
    if (start) searchParams.set('start', start)
    if (end) searchParams.set('end', end)
    const query = searchParams.toString()
    return this.request<RestDay[]>(`/rest-days${query ? `?${query}` : ''}`)
  }

  async createRestDay(data: CreateRestDayDto): Promise<RestDay> {
    return this.request<RestDay>('/rest-days', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async deleteRestDay(id: number): Promise<void> {
    await this.request(`/rest-days/${id}`, { method: 'DELETE' })
  }

  async updateRestDay(id: number, data: CreateRestDayDto): Promise<RestDay> {
    return this.request<RestDay>(`/rest-days/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  async checkRestDay(date: string): Promise<{ isRestDay: boolean; restDay?: RestDay }> {
    return this.request(`/rest-days/check/${date}`)
  }

  async getLunarMarkers(): Promise<LunarMarker[]> {
    return this.request<LunarMarker[]>('/lunar-markers')
  }

  async createLunarMarker(data: CreateLunarMarkerDto): Promise<LunarMarker> {
    return this.request<LunarMarker>('/lunar-markers', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateLunarMarker(id: number, data: Partial<CreateLunarMarkerDto>): Promise<LunarMarker> {
    return this.request<LunarMarker>(`/lunar-markers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  async deleteLunarMarker(id: number): Promise<void> {
    await this.request(`/lunar-markers/${id}`, { method: 'DELETE' })
  }

  async getLunarMarkerDates(start: string, end: string): Promise<Array<{ date: string; marker: LunarMarker }>> {
    const searchParams = new URLSearchParams()
    searchParams.set('start', start)
    searchParams.set('end', end)
    return this.request(`/lunar-markers/dates?${searchParams.toString()}`)
  }

  async getWorkoutTypes(): Promise<WorkoutTypeItem[]> {
    // console.log('[DEBUG] Calling API /workout-types...')
    const result = await this.request<WorkoutTypeItem[]>('/workout-types')
    // console.log('[DEBUG] API /workout-types raw response:', result)
    return result
  }

  async createWorkoutType(data: CreateWorkoutTypeDto): Promise<WorkoutTypeItem> {
    return this.request<WorkoutTypeItem>('/workout-types', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateWorkoutType(id: number, data: UpdateWorkoutTypeDto): Promise<WorkoutTypeItem> {
    return this.request<WorkoutTypeItem>(`/workout-types/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  async deleteWorkoutType(id: number): Promise<void> {
    await this.request(`/workout-types/${id}`, { method: 'DELETE' })
  }
}

export const api = new ApiService()
