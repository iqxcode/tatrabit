import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'

export default defineConfig({
  main: {
    build: {
      rollupOptions: { input: { index: 'src/main/index.ts', engine: 'src/engine/process.ts' } }
    }
  },
  preload: { build: { rollupOptions: { input: 'src/preload/index.ts' } } },
  renderer: { root: 'src/renderer', build: { rollupOptions: { input: 'src/renderer/index.html' } }, plugins: [react()] }
})
