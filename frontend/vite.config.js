import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { env } from 'node:process'

// https://vite.dev/config/
export default defineConfig({
  base: env.VITE_APP_BASE_PATH ? `${env.VITE_APP_BASE_PATH.replace(/\/$/, '')}/` : '/',
  plugins: [react()],
})
