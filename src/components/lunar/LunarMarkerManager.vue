<script setup lang="ts">
import { ref } from 'vue'
import { useLunarMarkersStore } from '@/stores/lunarMarkers'
import LunarMarkerModal from '@/components/lunar/LunarMarkerModal.vue'
import type { LunarMarker } from '@/services/types'

const lunarMarkersStore = useLunarMarkersStore()

const showModal = ref(false)
const editingMarker = ref<LunarMarker | null>(null)

function formatType(type: string): string {
  const labels: Record<string, string> = {
    monthly: '每月',
    yearly: '每年',
    once: '单次',
  }
  return labels[type] || type
}

function formatLunarDate(marker: LunarMarker): string {
  const months = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
  const month = marker.lunarMonth && marker.type === 'yearly' ? months[marker.lunarMonth - 1] + ' ' : ''
  const days = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十']
  return `${month}${days[marker.lunarDay - 1] || ''}`
}

function handleEdit(marker: LunarMarker) {
  editingMarker.value = marker
  showModal.value = true
}

function handleAdd() {
  editingMarker.value = null
  showModal.value = true
}

function handleClose() {
  showModal.value = false
  editingMarker.value = null
}

async function handleDelete(id: number) {
  if (confirm('确定要删除这个农历标记吗？')) {
    await lunarMarkersStore.deleteMarker(id)
  }
}
</script>

<template>
  <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-lg font-bold text-gray-800">农历标记管理</h3>
      <button
        @click="handleAdd"
        class="px-3 py-1 text-sm bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
      >
        + 添加
      </button>
    </div>

    <div v-if="lunarMarkersStore.markers.length === 0" class="text-center py-8 text-gray-400">
      <span class="text-2xl">🌙</span>
      <p class="mt-2">暂无农历标记</p>
    </div>

    <div v-else class="space-y-2 max-h-64 overflow-y-auto">
      <div
        v-for="marker in lunarMarkersStore.markers"
        :key="marker.id"
        class="flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <div class="flex items-center gap-3">
          <span
            class="w-8 h-8 rounded-full flex items-center justify-center text-lg"
            :style="{ backgroundColor: marker.color + '20' }"
          >
            {{ marker.icon || '🌙' }}
          </span>
          <div>
            <div class="font-medium text-gray-800">{{ marker.label }}</div>
            <div class="text-xs text-gray-500">
              {{ formatLunarDate(marker) }} · {{ formatType(marker.type) }}
            </div>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button
            @click="handleEdit(marker)"
            class="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded"
            title="编辑"
          >
            ✏️
          </button>
          <button
            @click="handleDelete(marker.id!)"
            class="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded"
            title="删除"
          >
            🗑️
          </button>
        </div>
      </div>
    </div>

    <LunarMarkerModal
      v-if="showModal"
      :is-open="showModal"
      :editing-marker="editingMarker"
      @close="handleClose"
    />
  </div>
</template>
