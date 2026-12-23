import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rollupOptions: {
      input: { popup: 'popup.html', options: 'options.html' },
      output: { entryFileNames: '[name].js' }
    }
  }
})
