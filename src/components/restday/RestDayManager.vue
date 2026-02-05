<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRestDaysStore } from '@/stores/restdays'
import RestDayModal from '@/components/restday/RestDayModal.vue'
import type { RestDay, CreateRestDayDto } from '@/services/types'

const restDaysStore = useRestDaysStore()

const showModal = ref(false)
const editingRestDay = ref<RestDay | null>(null)

const categoryLabels: Record<string, string> = {
  work: '💼 工作',
  personal: '🏠 个人',
  health: '🏥 健康',
  travel: '✈️ 出行',
  other: '📌 其他',
}

const categoryColors: Record<string, string> = {
  work: 'bg-blue-100 text-blue-700',
  personal: 'bg-green-100 text-green-700',
  health: 'bg-red-100 text-red-700',
  travel: 'bg-purple-100 text-purple-700',
  other: 'bg-gray-100 text-gray-700',
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric', weekday: 'short' })
}

function getPatternLabel(restDay: RestDay): string {
  if (!restDay.isRecurring) return '单次'
  if (restDay.recurringPattern?.type === 'weekly') {
    const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    return `每周${weekDays[restDay.recurringPattern.value] || ''}`
  }
  if (restDay.recurringPattern?.type === 'monthly') {
    return `每月${restDay.recurringPattern.value}日`
  }
  return '重复'
}

function handleEdit(restDay: RestDay) {
  editingRestDay.value = restDay
  showModal.value = true
}

function handleAdd() {
  editingRestDay.value = null
  showModal.value = true
}

function handleClose() {
  showModal.value = false
  editingRestDay.value = null
}

async function handleDelete(id: number) {
  if (confirm('确定要删除这个休息日吗？')) {
    await restDaysStore.deleteRestDay(id)
  }
}
</script>

<template>
  <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-lg font-bold text-gray-800">休息日管理</h3>
      <button
        @click="handleAdd"
        class="px-3 py-1 text-sm bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
      >
        + 添加
      </button>
    </div>

    <div v-if="restDaysStore.restDays.length === 0" class="text-center py-8 text-gray-400">
      <span class="text-2xl">🛋️</span>
      <p class="mt-2">暂无休息日</p>
    </div>

    <div v-else class="space-y-2 max-h-64 overflow-y-auto">
      <div
        v-for="restDay in restDaysStore.sortedRestDays"
        :key="restDay.id"
        class="flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <div class="flex items-center gap-3">
          <span
            class="px-2 py-1 rounded text-xs font-medium"
            :class="categoryColors[restDay.category] || categoryColors.other"
          >
            {{ categoryLabels[restDay.category] || '📌 其他' }}
          </span>
          <div>
            <div class="font-medium text-gray-800">{{ formatDate(restDay.date) }}</div>
            <div class="text-xs text-gray-500">{{ restDay.reason }}</div>
            <div class="text-xs text-purple-600">{{ getPatternLabel(restDay) }}</div>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button
            @click="handleEdit(restDay)"
            class="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded"
            title="编辑"
          >
            ✏️
          </button>
          <button
            @click="handleDelete(restDay.id!)"
            class="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded"
            title="删除"
          >
            🗑️
          </button>
        </div>
      </div>
    </div>

    <RestDayModal
      v-if="showModal"
      :is-open="showModal"
      :editing-rest-day="editingRestDay"
      @close="handleClose"
    />
  </div>
</template>
