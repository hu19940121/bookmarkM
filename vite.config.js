import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rollupOptions: {
      input: { popup: 'popup.html', options: 'options.html', background: 'src/background.ts' },
      output: { entryFileNames: '[name].js' }
    }
  }
})
