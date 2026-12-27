import tailwind from '@tailwindcss/vite'
export default {
  plugins: [tailwind()],
  build: {
    rollupOptions: {
      input: {
        app: 'index.html',
        worker: 'src/worker.ts',
        youtube: 'src/youtube.ts',
      },
      output: { entryFileNames: '[name].js' },
    },
  },
}
