import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' makes the build work on GitHub Pages under any repo name
export default defineConfig({
  plugins: [react()],
  base: './',
  // MedlinePlus does not allow direct browser requests, so relay them.
  // Works with `npm run dev` and `npm run preview`, not on GitHub Pages.
  server: {
    proxy: {
      '/medline': {
        target: 'https://wsearch.nlm.nih.gov',
        changeOrigin: true,
        rewrite: path => path.replace(/^\/medline/, ''),
      },
    },
  },
})
