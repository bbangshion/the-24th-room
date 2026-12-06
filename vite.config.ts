import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: { target: 'es2021', reportCompressedSize: true, dynamicImportVarsOptions: { exclude: ['**/museum/src/stage.js'] } },
})
