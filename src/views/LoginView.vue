<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const password = ref('')
const rememberMe = ref(false)
const error = ref('')
const isLoading = ref(false)

async function handleLogin() {
  if (!password.value) {
    error.value = '请输入密码'
    return
  }

  isLoading.value = true
  error.value = ''

  const success = await authStore.login(password.value, rememberMe.value)
  
  if (success) {
    // 登录成功后，重定向到原始请求的页面或首页
    const redirect = router.currentRoute.value.query.redirect as string
    router.push(redirect || '/')
  } else {
    error.value = authStore.error || '登录失败'
  }
  
  isLoading.value = false
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
    <div class="w-full max-w-md">
      <div class="bg-white rounded-2xl shadow-xl p-8">
        <div class="text-center mb-8">
          <div class="text-5xl mb-4">💪</div>
          <h1 class="text-2xl font-bold text-gray-800">健身追踪</h1>
          <p class="text-gray-500 mt-2">记录你的每一次进步</p>
        </div>

        <form @submit.prevent="handleLogin" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">密码</label>
            <input
              v-model="password"
              type="password"
              placeholder="请输入访问密码"
              class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
              @input="error = ''"
            />
          </div>

          <div class="flex items-center gap-2">
            <input
              v-model="rememberMe"
              type="checkbox"
              id="remember"
              class="w-4 h-4 text-blue-500 rounded focus:ring-blue-200"
            />
            <label for="remember" class="text-sm text-gray-600">记住我</label>
          </div>

          <div v-if="error" class="p-3 bg-red-50 text-red-500 rounded-lg text-sm">
            {{ error }}
          </div>

          <button
            type="submit"
            :disabled="isLoading"
            class="w-full py-3 px-6 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ isLoading ? '登录中...' : '进入' }}
          </button>
        </form>

        <div class="mt-6 text-center text-sm text-gray-400">
          <p>个人健身追踪应用</p>
        </div>
      </div>
    </div>
  </div>
</template>
