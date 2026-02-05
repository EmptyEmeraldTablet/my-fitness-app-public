import { ref, computed } from 'vue'
import lunar from 'lunar-javascript'
const { Solar } = lunar
import type { Workout, PlannedWorkout, ComplianceRecord, LunarDate } from '@/services/types'
import { useWorkoutsStore } from '@/stores/workouts'
import { usePlansStore } from '@/stores/plans'
import { useRestDaysStore } from '@/stores/restdays'
import { useLunarMarkersStore } from '@/stores/lunarMarkers'

export interface CalendarDay {
  date: number | null
  fullDate: string | null
  isCurrentMonth: boolean
  isToday: boolean
  isWeekend: boolean
  workouts: Workout[]
  plannedWorkouts: PlannedWorkout[]
  complianceType?: 'ontime' | 'early' | 'late'
  lunarDate: LunarDate | null
  lunarMarkers: any[]
  isRestDay: boolean
  totalDuration: number
}

function formatDateToString(date: Date): string {
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).replace(/\//g, '-')
}

export function useCalendar() {
  const currentDate = ref(new Date())
  const viewMode = ref<'month' | 'week'>('month')

  const currentYear = computed(() => currentDate.value.getFullYear())
  const currentMonth = computed(() => currentDate.value.getMonth() + 1)
  const currentMonthName = computed(() => `${currentYear.value}年${currentMonth.value}月`)

  const workoutsStore = useWorkoutsStore()
  const plansStore = usePlansStore()
  const restDaysStore = useRestDaysStore()
  const lunarMarkersStore = useLunarMarkersStore()

  const calendarDays = computed((): CalendarDay[] => {
    const year = currentYear.value
    const month = currentMonth.value - 1
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const firstDayOfWeek = firstDay.getDay()
    const todayStr = formatDateToString(new Date())

    const days: CalendarDay[] = []

    const workoutsByDate = workoutsStore.workoutsByDate
    const plannedByDate = new Map<string, PlannedWorkout[]>()
    plansStore.plannedWorkouts.forEach(p => {
      const date = (p.date || '').split('T')[0] as string
      if (date) {
        const existing = plannedByDate.get(date) || []
        plannedByDate.set(date, [...existing, p])
      }
    })

    function createDay(date: Date, isCurrentMonth: boolean): CalendarDay {
      const dateStr = formatDateToString(date)
      const dayWorkouts = workoutsByDate.get(dateStr) || []
      const dayPlanned = plannedByDate.get(dateStr) || []
      const complianceRecord = plansStore.complianceRecords.find(
        r => r.actualDate === dateStr
      )

      let lunarDate: LunarDate | null = null
      try {
        const solar = Solar.fromYmd(date.getFullYear(), date.getMonth() + 1, date.getDate())
        const lunarInfo = solar.getLunar()
        lunarDate = {
          year: lunarInfo.getYear(),
          month: lunarInfo.getMonth(),
          day: lunarInfo.getDay(),
          monthCn: lunarInfo.getMonthInChinese(),
          dayCn: lunarInfo.getDayInChinese(),
          festival: lunarInfo.getFestivals().join(' '),
          term: lunarInfo.getJieQi() || undefined,
        }
      } catch (e) {
        // 忽略农历计算错误
      }

      return {
        date: date.getDate(),
        fullDate: dateStr,
        isCurrentMonth,
        isToday: dateStr === todayStr,
        isWeekend: date.getDay() === 0 || date.getDay() === 6,
        workouts: dayWorkouts,
        plannedWorkouts: dayPlanned,
        complianceType: complianceRecord?.complianceType as 'ontime' | 'early' | 'late' | undefined,
        lunarDate,
        lunarMarkers: lunarMarkersStore.getMarkersForDate(dateStr),
        isRestDay: restDaysStore.isRestDay(dateStr),
        totalDuration: dayWorkouts.reduce((sum, w) => sum + w.duration, 0),
      }
    }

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

  const calendarWeeks = computed(() => {
    const weeks: CalendarDay[][] = []
    for (let i = 0; i < calendarDays.value.length; i += 7) {
      weeks.push(calendarDays.value.slice(i, i + 7))
    }
    return weeks
  })

  function prevMonth() {
    currentDate.value = new Date(currentYear.value, currentMonth.value - 2, 1)
  }

  function nextMonth() {
    currentDate.value = new Date(currentYear.value, currentMonth.value, 1)
  }

  function goToToday() {
    currentDate.value = new Date()
  }

  function handleMonthChange() {
    const startDate = `${currentYear.value}-${String(currentMonth.value).padStart(2, '0')}-01`
    const endDate = `${currentYear.value}-${String(currentMonth.value).padStart(2, '0')}-31`
    workoutsStore.fetchWorkouts({ start: startDate, end: endDate })
    plansStore.fetchPlannedWorkouts(startDate, endDate)
  }

  return {
    currentDate,
    viewMode,
    currentYear,
    currentMonth,
    currentMonthName,
    calendarDays,
    calendarWeeks,
    prevMonth,
    nextMonth,
    goToToday,
    handleMonthChange,
  }
}
