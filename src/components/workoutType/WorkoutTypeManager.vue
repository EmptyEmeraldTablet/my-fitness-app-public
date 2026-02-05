<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useWorkoutTypesStore } from '@/stores/workoutTypes'
import type { WorkoutTypeItem, CreateWorkoutTypeDto } from '@/services/types'

const workoutTypesStore = useWorkoutTypesStore()

const showForm = ref(false)
const editingType = ref<WorkoutTypeItem | null>(null)
const formRef = ref<HTMLFormElement | null>(null)

const defaultTypes = computed(() => workoutTypesStore.defaultTypes)
const customTypes = computed(() => workoutTypesStore.customTypes)
const isLoading = computed(() => workoutTypesStore.isLoading)

const form = ref<CreateWorkoutTypeDto>({
  name: '',
  icon: '⚡',
  color: '#6b7280',
  category: 'sports',
})

const availableIcons = ['🏃', '🚴', '🏊', '🚶', '💥', '🏋️', '🧘', '⚡', '🏸', '⚽', '🏀', '🎾', '🏔️', '🧗', '🏌️', '🎿', '🛷', '🥊', '🕺', '💃']

const availableColors = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16',
  '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#3b82f6',
  '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899',
]

const availableCategories = [
  { value: 'cardio', label: '有氧运动' },
  { value: 'strength', label: '力量训练' },
  { value: 'flexibility', label: '柔韧性' },
  { value: 'sports', label: '球类运动' },
]

async function refreshTypes() {
  await workoutTypesStore.fetchWorkoutTypes()
}

function openCreateForm() {
  editingType.value = null
  form.value = {
    name: '',
    icon: '⚡',
    color: '#6b7280',
    category: 'sports',
  }
  showForm.value = true
}

function openEditForm(type: WorkoutTypeItem) {
  editingType.value = type
  form.value = {
    name: type.name,
    icon: type.icon,
    color: type.color,
    category: type.category,
  }
  showForm.value = true
}

function closeForm() {
  showForm.value = false
  editingType.value = null
}

async function handleSubmit() {
  if (!form.value.name.trim()) return

  if (editingType.value) {
    await workoutTypesStore.updateWorkoutType(editingType.value.id, form.value)
  } else {
    await workoutTypesStore.createWorkoutType(form.value)
  }

  if (!workoutTypesStore.error) {
    closeForm()
    await refreshTypes()
  }
}

async function handleDelete(type: WorkoutTypeItem) {
  if (confirm(`确定要删除运动类型"${type.name}"吗？此操作不可恢复。`)) {
    const success = await workoutTypesStore.deleteWorkoutType(type.id)
    if (success) {
      await refreshTypes()
    } else if (workoutTypesStore.error) {
      alert(workoutTypesStore.error)
    }
  }
}

onMounted(async () => {
  // console.log('[DEBUG] WorkoutTypeManager mounted, fetching types...')
  await refreshTypes()
  // console.log('[DEBUG] After refresh - defaultTypes:', defaultTypes.value.length)
  // console.log('[DEBUG] After refresh - customTypes:', customTypes.value.length)
  // console.log('[DEBUG] Store workoutTypes raw:', workoutTypesStore.workoutTypes)
})
</script>

<template>
  <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
    <div class="flex items-center justify-between mb-4">
      <h2 class="text-lg font-semibold text-gray-800">运动类型管理</h2>
      <button
        @click="openCreateForm"
        class="px-3 py-1.5 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 transition-colors"
      >
        + 添加自定义类型
      </button>
    </div>

    <div v-if="workoutTypesStore.error" class="mb-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm">
      {{ workoutTypesStore.error }}
    </div>

    <div class="space-y-4">
      <div>
        <h3 class="text-sm font-medium text-gray-500 mb-2">系统默认类型</h3>
        <div class="grid grid-cols-4 gap-2">
          <div
            v-for="type in defaultTypes"
            :key="type.id"
            class="p-3 rounded-lg border border-gray-200 bg-gray-50 text-center"
          >
            <div class="text-2xl mb-1">{{ type.icon }}</div>
            <div class="text-xs font-medium text-gray-700">{{ type.name }}</div>
          </div>
        </div>
      </div>

      <div v-if="customTypes.length > 0">
        <h3 class="text-sm font-medium text-gray-500 mb-2">自定义类型</h3>
        <div class="space-y-2">
          <div
            v-for="type in customTypes"
            :key="type.id"
            class="flex items-center justify-between p-3 rounded-lg border border-gray-200"
          >
            <div class="flex items-center gap-3">
              <div
                class="w-10 h-10 rounded-full flex items-center justify-center text-xl"
                :style="{ backgroundColor: type.color + '20' }"
              >
                {{ type.icon }}
              </div>
              <div>
                <div class="font-medium text-gray-800">{{ type.name }}</div>
                <div class="text-xs text-gray-500">{{ type.category }}</div>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <button
                @click="openEditForm(type)"
                class="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                title="编辑"
              >
                ✏️
              </button>
              <button
                @click="handleDelete(type)"
                class="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                title="删除"
              >
                🗑️
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="customTypes.length === 0" class="text-center py-6 text-gray-400">
        <div class="text-3xl mb-2">📝</div>
        <div class="text-sm">暂无自定义运动类型</div>
        <div class="text-xs mt-1">点击上方按钮添加</div>
      </div>
    </div>

    <div v-if="showForm" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50" @click.self="closeForm">
      <div class="bg-white rounded-xl p-6 w-full max-w-md mx-4">
        <h3 class="text-lg font-semibold text-gray-800 mb-4">
          {{ editingType ? '编辑' : '添加' }}运动类型
        </h3>

        <form @submit.prevent="handleSubmit" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">名称</label>
            <input
              v-model="form.name"
              type="text"
              maxlength="10"
              placeholder="输入类型名称"
              class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 outline-none"
              required
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">图标</label>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="icon in availableIcons"
                :key="icon"
                type="button"
                @click="form.icon = icon"
                class="w-10 h-10 rounded-lg border-2 transition-all text-xl"
                :class="form.icon === icon
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'"
              >
                {{ icon }}
              </button>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">颜色</label>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="color in availableColors"
                :key="color"
                type="button"
                @click="form.color = color"
                class="w-8 h-8 rounded-lg border-2 transition-all"
                :class="form.color === color
                  ? 'border-gray-800 scale-110'
                  : 'border-transparent hover:scale-105'"
                :style="{ backgroundColor: color }"
              ></button>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">分类</label>
            <select
              v-model="form.category"
              class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 outline-none"
            >
              <option v-for="cat in availableCategories" :key="cat.value" :value="cat.value">
                {{ cat.label }}
              </option>
            </select>
          </div>

          <div class="flex gap-3 pt-2">
            <button
              type="submit"
              :disabled="isLoading || !form.name.trim()"
              class="flex-1 py-3 px-6 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 transition-colors disabled:opacity-50"
            >
              {{ isLoading ? '保存中...' : '保存' }}
            </button>
            <button
              type="button"
              @click="closeForm"
              class="py-3 px-6 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
            >
              取消
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
