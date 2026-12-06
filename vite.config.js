import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { contactApi } from './dev/contact-api.js'

export default defineConfig(({ mode }) => ({
  plugins: [react(), contactApi(loadEnv(mode, process.cwd(), ''))],
  server: {
    port: 3000,
    open: true
  }
}))
