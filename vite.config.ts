import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'
import { cloudflare } from "@cloudflare/vite-plugin"

export default defineConfig({
	plugins: [
		vue(),
		vueDevTools(),
		tailwindcss(),
		cloudflare()
	],
	resolve: {
		alias: {
			'@': fileURLToPath(new URL('./src', import.meta.url))
		},
	},
	server: {
		host: '0.0.0.0',
		port: 5173,
		proxy: {
			'/api': {
				target: 'http://localhost:8787',
				changeOrigin: true,
			}
		}
	},
	build: {
		chunkSizeWarningLimit: 300,
		rollupOptions: {
			output: {
				manualChunks: {
					'vendor-vue': ['vue', 'vue-router', 'pinia'],
					'vendor-ui': ['@vueuse/core'],
					'utils': ['date-fns', 'lodash-es']
				},
				chunkFileNames: 'assets/[name]-[hash].js',
				entryFileNames: 'assets/[name]-[hash].js',
				assetFileNames: 'assets/[name]-[hash].[ext]'
			}
		}
	}
})
