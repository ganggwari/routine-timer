import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { defineConfig } from 'vite'

// 파일 하나로 합친 index.html 만들기 (더블클릭으로 열기용)
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    viteSingleFile(),
    {
      name: 'pretendard-cdn',
      transformIndexHtml: () => [{ tag: 'link', attrs: { rel: 'stylesheet', href: 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css' }, injectTo: 'head' }],
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css': path.resolve(import.meta.dirname, './src/empty.css'),
    },
  },
  build: { outDir: 'dist-single', copyPublicDir: false },
})
