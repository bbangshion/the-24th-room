import {yearPlugin195} from './scripts/year195.mjs'
import {blogIndex} from './scripts/blogIndex'
import { memberMediaIndex } from './scripts/memberMediaIndex'
import { memberPhotoIndex } from './scripts/memberPhotoIndex'
import { objektCardIndex } from './scripts/objektCardIndex'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  worker: { format: 'es' },
  plugins: [react(), tailwindcss(), objektCardIndex(), memberPhotoIndex(), memberMediaIndex(), blogIndex(), yearPlugin195()],
  build: { target: 'es2021', reportCompressedSize: true,
    rollupOptions: {output:{manualChunks(id){
      if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react-runtime'
      if (/\/i18n\/(messages|record-copy|v5-copy)\.json$/.test(id)) return 'archive-languages'
    }}},
    dynamicImportVarsOptions: { exclude: ['**/museum/src/stage.js'] } },
})
