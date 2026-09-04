import { defineConfig } from 'vite'
import { cloudflare } from '@cloudflare/vite-plugin'

// Relative base keeps the built site portable to any static host, including
// subdirectory deployments. Hash-based routing means every route resolves
// against the same index.html, so relative asset URLs stay correct.
export default defineConfig({
  base: './',
  plugins: [cloudflare()],
  build: {
    target: 'es2022',
    cssMinify: true,
    reportCompressedSize: true,
  },
})
