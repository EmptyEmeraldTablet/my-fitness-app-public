import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { LunarMarker, CreateLunarMarkerDto } from '@/services/types'
import { api } from '@/services/api'

interface LunarMarkerDate {
  date: string
  marker: LunarMarker
}

export const useLunarMarkersStore = defineStore('lunarMarkers', () => {
  const markers = ref<LunarMarker[]>([])
  const markerDates = ref<Map<string, LunarMarker[]>>(new Map())
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  const activeMarkers = computed(() => markers.value.filter(m => m.isActive))

  function getMarkersForDate(date: string): LunarMarker[] {
    return markerDates.value.get(date) || []
  }

  function hasMarkerOnDate(date: string): boolean {
    return markerDates.value.has(date)
  }

  async function fetchMarkers() {
    try {
      isLoading.value = true
      error.value = null
      markers.value = await api.getLunarMarkers()
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取农历标记失败'
    } finally {
      isLoading.value = false
    }
  }

  async function fetchMarkerDates(start: string, end: string) {
    try {
      isLoading.value = true
      error.value = null
      const dates: LunarMarkerDate[] = await api.getLunarMarkerDates(start, end)
      const dateMap = new Map<string, LunarMarker[]>()
      dates.forEach(({ date, marker }) => {
        const existing = dateMap.get(date) || []
        dateMap.set(date, [...existing, marker])
      })
      markerDates.value = dateMap
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取农历标记日期失败'
    } finally {
      isLoading.value = false
    }
  }

  async function addMarker(data: CreateLunarMarkerDto): Promise<LunarMarker | null> {
    try {
      isLoading.value = true
      error.value = null
      const newMarker = await api.createLunarMarker(data)
      markers.value.push(newMarker)
      return newMarker
    } catch (e) {
      error.value = e instanceof Error ? e.message : '添加农历标记失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  async function updateMarker(id: number, data: Partial<CreateLunarMarkerDto>): Promise<LunarMarker | null> {
    try {
      isLoading.value = true
      error.value = null
      const updated = await api.updateLunarMarker(id, data)
      const index = markers.value.findIndex(m => m.id === id)
      if (index !== -1) {
        markers.value[index] = updated
      }
      return updated
    } catch (e) {
      error.value = e instanceof Error ? e.message : '更新农历标记失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  async function deleteMarker(id: number): Promise<boolean> {
    try {
      isLoading.value = true
      error.value = null
      await api.deleteLunarMarker(id)
      markers.value = markers.value.filter(m => m.id !== id)
      return true
    } catch (e) {
      error.value = e instanceof Error ? e.message : '删除农历标记失败'
      return false
    } finally {
      isLoading.value = false
    }
  }

  return {
    markers,
    markerDates,
    activeMarkers,
    isLoading,
    error,
    getMarkersForDate,
    hasMarkerOnDate,
    fetchMarkers,
    fetchMarkerDates,
    addMarker,
    updateMarker,
    deleteMarker,
  }
})
