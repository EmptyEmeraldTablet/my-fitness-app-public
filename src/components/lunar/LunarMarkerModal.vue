<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useLunarMarkersStore } from '@/stores/lunarMarkers'
import type { LunarMarker, CreateLunarMarkerDto } from '@/services/types'

const props = defineProps<{
  isOpen: boolean
  editingMarker?: LunarMarker | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const lunarMarkersStore = useLunarMarkersStore()

const form = ref({
  type: 'monthly' as 'monthly' | 'yearly' | 'once',
  lunarMonth: 1,
  lunarDay: 1,
  label: '',
  color: '#FFD700',
  icon: '🌙',
})

const typeOptions = [
  { value: 'monthly', label: '每月', description: '每个月的那一天' },
  { value: 'yearly', label: '每年', description: '农历每年固定日期' },
  { value: 'once', label: '单次', description: '特定年份的日期' },
]

const lunarMonths = [
  '正月', '二月', '三月', '四月', '五月', '六月',
  '七月', '八月', '九月', '十月', '十一月', '十二月'
]

const lunarDays = Array.from({ length: 30 }, (_, i) => {
  const dayNum = i + 1
  let label = ''
  if (dayNum === 1) label = '初一'
  else if (dayNum === 10) label = '初十'
  else if (dayNum === 15) label = '十五'
  else if (dayNum === 20) label = '二十'
  else if (dayNum === 30) label = '三十'
  else {
    const firstDigit = Math.floor((dayNum - 1) / 10)
    const secondDigit = (dayNum - 1) % 10
    const tensArr = ['', '十', '二十', '三十']
    const onesArr = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九']
    const tens = tensArr[firstDigit] || ''
    const ones = onesArr[secondDigit] || ''
    label = tens + ones
  }
  return { value: dayNum, label }
})

const presetMarkers = [
  { label: '初一', lunarDay: 1, color: '#FFD700', icon: '🌙' },
  { label: '十五', lunarDay: 15, color: '#FFD700', icon: '🌕' },
  { label: '除夕', lunarDay: 30, color: '#FF4500', icon: '🧧' },
  { label: '春节', lunarMonth: 1, lunarDay: 1, color: '#FF0000', icon: '🎆' },
  { label: '元宵节', lunarMonth: 1, lunarDay: 15, color: '#FF6B6B', icon: '🏮' },
  { label: '端午节', lunarMonth: 5, lunarDay: 5, color: '#228B22', icon: '🍃' },
  { label: '中秋节', lunarMonth: 8, lunarDay: 15, color: '#FF8C00', icon: '🌕' },
]

const colorOptions = [
  '#FFD700', '#FF6B6B', '#45B7D1', '#96CEB4',
  '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
  '#BB8FCE', '#85C1E9', '#F8B500', '#FF4500',
]

const canSubmit = computed(() => {
  return form.value.label.length > 0 && form.value.lunarDay > 0
})

watch(() => props.editingMarker, (marker) => {
  if (marker) {
    form.value = {
      type: marker.type as 'monthly' | 'yearly' | 'once',
      lunarMonth: marker.lunarMonth || 1,
      lunarDay: marker.lunarDay,
      label: marker.label,
      color: marker.color || '#FFD700',
      icon: marker.icon || '🌙',
    }
  }
}, { immediate: true })

const isEditing = computed(() => !!props.editingMarker)

function applyPreset(preset: typeof presetMarkers[0]) {
  form.value.lunarMonth = preset.lunarMonth || 1
  form.value.lunarDay = preset.lunarDay || 1
  form.value.label = preset.label
  form.value.color = preset.color
  form.value.icon = preset.icon
}

async function handleSubmit() {
  if (!canSubmit.value) return

  const data = {
    type: form.value.type,
    lunarMonth: form.value.type === 'yearly' ? form.value.lunarMonth : undefined,
    lunarDay: form.value.lunarDay,
    label: form.value.label,
    color: form.value.color,
    icon: form.value.icon,
    isActive: true,
  }

  if (props.editingMarker) {
    await lunarMarkersStore.updateMarker(props.editingMarker.id, data)
  } else {
    await lunarMarkersStore.addMarker(data)
  }

  emit('close')
  resetForm()
}

function resetForm() {
  form.value = {
    type: 'monthly',
    lunarMonth: 1,
    lunarDay: 1,
    label: '',
    color: '#FFD700',
    icon: '🌙',
  }
}

function handleClose() {
  resetForm()
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="isOpen"
        class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
        @click.self="handleClose"
      >
        <div class="bg-white rounded-xl p-6 w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-bold text-gray-800">
              {{ isEditing ? '编辑农历标记' : '添加农历标记' }}
            </h3>
            <button
              @click="handleClose"
              class="text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          </div>

          <form @submit.prevent="handleSubmit" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">
                标记类型
              </label>
              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="opt in typeOptions"
                  :key="opt.value"
                  type="button"
                  @click="form.type = opt.value as any"
                  class="p-3 rounded-lg border-2 text-center transition-all"
                  :class="form.type === opt.value
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'"
                >
                  <div class="font-medium">{{ opt.label }}</div>
                  <div class="text-xs text-gray-500">{{ opt.description }}</div>
                </button>
              </div>
            </div>

            <div v-if="form.type === 'yearly'" class="space-y-3">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">
                  农历月份
                </label>
                <select
                  v-model="form.lunarMonth"
                  class="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-blue-500 outline-none"
                >
                  <option
                    v-for="(month, index) in lunarMonths"
                    :key="index + 1"
                    :value="index + 1"
                  >
                    {{ month }}
                  </option>
                </select>
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">
                农历日期
              </label>
              <select
                v-model="form.lunarDay"
                class="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-blue-500 outline-none"
              >
                <option
                  v-for="day in lunarDays"
                  :key="day.value"
                  :value="day.value"
                >
                  {{ day.label }}
                </option>
              </select>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">
                标签名称
              </label>
              <input
                v-model="form.label"
                type="text"
                placeholder="例如：初一、十五、春节"
                class="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">
                颜色
              </label>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="color in colorOptions"
                  :key="color"
                  type="button"
                  @click="form.color = color"
                  class="w-8 h-8 rounded-full border-2 transition-transform hover:scale-110"
                  :style="{ backgroundColor: color }"
                  :class="form.color === color ? 'border-gray-800 scale-110' : 'border-transparent'"
                />
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">
                预设标记
              </label>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="preset in presetMarkers"
                  :key="preset.label"
                  type="button"
                  @click="applyPreset(preset)"
                  class="px-3 py-1.5 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-colors text-sm"
                >
                  {{ preset.icon }} {{ preset.label }}
                </button>
              </div>
            </div>

            <div class="flex gap-3 pt-2">
              <button
                type="submit"
                :disabled="!canSubmit || lunarMarkersStore.isLoading"
                class="flex-1 py-3 px-6 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 transition-colors disabled:opacity-50"
              >
                {{ lunarMarkersStore.isLoading ? '保存中...' : (isEditing ? '更新' : '保存') }}
              </button>
              <button
                type="button"
                @click="handleClose"
                class="py-3 px-6 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
              >
                取消
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>
