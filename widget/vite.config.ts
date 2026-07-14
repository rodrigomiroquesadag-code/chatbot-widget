import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react()],
  publicDir: false,
  define: {
    // React reads process.env.NODE_ENV internally; replace it at build time
    // so the IIFE bundle doesn't reference `process` (undefined in browsers).
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  build: {
    lib: {
      entry: resolve(__dirname, 'src/main.tsx'),
      name: 'ChatWidget',
      formats: ['iife'],
      fileName: () => 'widget.js',
    },
    outDir: resolve(__dirname, '../public'),
    emptyOutDir: false,
  },
})
