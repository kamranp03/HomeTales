import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // One .env for the whole repo. Only VITE_* values reach the browser.
  envDir: fileURLToPath(new URL('../..', import.meta.url)),
})
