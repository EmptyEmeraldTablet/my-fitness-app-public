<script setup lang="ts">
import WorkoutForm from '@/components/WorkoutForm.vue'
import type { Workout } from '@/services/types'

const props = defineProps<{
  workout?: Workout | null
  isOpen: boolean
  isLoading?: boolean
}>()

const emit = defineEmits<{
  submit: [data: any]
  cancel: []
}>()
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="isOpen"
        class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
        @click.self="emit('cancel')"
      >
        <div class="bg-white rounded-xl p-6 w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-bold text-gray-800">
              {{ workout ? '编辑记录' : '添加运动记录' }}
            </h3>
            <button
              @click="emit('cancel')"
              class="text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          </div>

          <WorkoutForm
            :workout="workout"
            :is-loading="isLoading"
            @submit="emit('submit', $event)"
            @cancel="emit('cancel')"
          />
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
