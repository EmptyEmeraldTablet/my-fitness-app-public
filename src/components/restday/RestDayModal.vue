<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRestDaysStore } from '@/stores/restdays'
import type { RestDay, CreateRestDayDto } from '@/services/types'

const props = defineProps<{
  isOpen: boolean
  editingRestDay?: RestDay | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const restDaysStore = useRestDaysStore()

const form = ref({
  date: '',
  reason: '',
  category: 'personal' as 'work' | 'personal' | 'health' | 'travel' | 'other',
  isRecurring: false,
  recurringType: 'weekly' as 'weekly' | 'monthly',
  recurringValue: 0,
})

const categoryOptions = [
  { value: 'work', label: '工作', icon: '💼' },
  { value: 'personal', label: '个人', icon: '🏠' },
  { value: 'health', label: '健康', icon: '🏥' },
  { value: 'travel', label: '出行', icon: '✈️' },
  { value: 'other', label: '其他', icon: '📌' },
]

const weekDays = [
  { value: 0, label: '周日' },
  { value: 1, label: '周一' },
  { value: 2, label: '周二' },
  { value: 3, label: '周三' },
  { value: 4, label: '周四' },
  { value: 5, label: '周五' },
  { value: 6, label: '周六' },
]

const monthDays = Array.from({ length: 31 }, (_, i) => ({
  value: i + 1,
  label: `${i + 1}日`,
}))

watch(() => props.editingRestDay, (restDay) => {
  if (restDay) {
    form.value = {
      date: restDay.date.split('T')[0] || '',
      reason: restDay.reason,
      category: restDay.category as any,
      isRecurring: restDay.isRecurring || false,
      recurringType: restDay.recurringPattern?.type === 'monthly' ? 'monthly' : 'weekly',
      recurringValue: restDay.recurringPattern?.value || 0,
    }
  }
}, { immediate: true })

const isEditing = computed(() => !!props.editingRestDay)

const canSubmit = computed(() => {
  return form.value.date && form.value.reason.length > 0
})

async function handleSubmit() {
  if (!canSubmit.value) return

  const data: CreateRestDayDto = {
    date: form.value.date,
    reason: form.value.reason,
    category: form.value.category,
    isRecurring: form.value.isRecurring,
  }

  if (form.value.isRecurring) {
    data.recurringPattern = {
      type: form.value.recurringType,
      value: form.value.recurringValue,
    }
  }

  if (isEditing.value && props.editingRestDay?.id) {
    await restDaysStore.updateRestDay(props.editingRestDay.id, data)
  } else {
    await restDaysStore.addRestDay(data)
  }
  emit('close')
  resetForm()
}

function resetForm() {
  form.value = {
    date: '',
    reason: '',
    category: 'personal',
    isRecurring: false,
    recurringType: 'weekly',
    recurringValue: 0,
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
        <div class="bg-white rounded-xl p-6 w-full max-w-md mx-4">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-bold text-gray-800">{{ isEditing ? '编辑休息日' : '添加休息日' }}</h3>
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
                日期
              </label>
              <input
                v-model="form.date"
                type="date"
                class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">
                原因
              </label>
              <input
                v-model="form.reason"
                type="text"
                placeholder="例如：出差、开会、生病等"
                class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">
                分类
              </label>
              <div class="grid grid-cols-5 gap-2">
                <button
                  v-for="opt in categoryOptions"
                  :key="opt.value"
                  type="button"
                  @click="form.category = opt.value as any"
                  class="p-2 rounded-lg border-2 text-center transition-all"
                  :class="form.category === opt.value
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'"
                >
                  <div class="text-lg mb-1">{{ opt.icon }}</div>
                  <div class="text-xs">{{ opt.label }}</div>
                </button>
              </div>
            </div>

            <div>
              <label class="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  v-model="form.isRecurring"
                  class="w-5 h-5 rounded border-gray-300 text-blue-500 focus:ring-blue-200"
                />
                <span class="text-sm text-gray-700">周期性休息日</span>
              </label>
            </div>

            <div v-if="form.isRecurring" class="space-y-3 p-4 bg-gray-50 rounded-xl">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">
                  重复周期
                </label>
                <div class="flex gap-2">
                  <button
                    type="button"
                    @click="form.recurringType = 'weekly'"
                    class="flex-1 py-2 rounded-lg border-2 text-sm font-medium transition-all"
                    :class="form.recurringType === 'weekly'
                      ? 'border-blue-500 bg-blue-50 text-blue-600'
                      : 'border-gray-200 hover:border-gray-300'"
                  >
                    每周
                  </button>
                  <button
                    type="button"
                    @click="form.recurringType = 'monthly'"
                    class="flex-1 py-2 rounded-lg border-2 text-sm font-medium transition-all"
                    :class="form.recurringType === 'monthly'
                      ? 'border-blue-500 bg-blue-50 text-blue-600'
                      : 'border-gray-200 hover:border-gray-300'"
                  >
                    每月
                  </button>
                </div>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">
                  {{ form.recurringType === 'weekly' ? '星期' : '日期' }}
                </label>
                <select
                  v-model="form.recurringValue"
                  class="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-blue-500 outline-none"
                >
                  <option
                    v-for="opt in form.recurringType === 'weekly' ? weekDays : monthDays"
                    :key="opt.value"
                    :value="opt.value"
                  >
                    {{ opt.label }}
                  </option>
                </select>
              </div>
            </div>

            <div class="flex gap-3 pt-2">
              <button
                type="submit"
                :disabled="!canSubmit || restDaysStore.isLoading"
                class="flex-1 py-3 px-6 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {{ restDaysStore.isLoading ? '保存中...' : (isEditing ? '更新' : '保存') }}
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

.modal-enter-active .bg-white,
.modal-leave-active .bg-white {
  transition: transform 0.2s ease;
}

.modal-enter-from .bg-white,
.modal-leave-to .bg-white {
  transform: scale(0.95);
}
</style>
