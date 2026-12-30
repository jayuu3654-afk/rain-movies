import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api/cinemeta': {
        target: 'https://v3-cinemeta.strem.io',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/cinemeta/, ''),
      },
      '/api/torrentio': {
        target: 'https://torrentio.strem.fun',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/torrentio/, ''),
      },
      '/api/opensubtitles': {
        target: 'https://opensubtitles-v3.strem.io',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/opensubtitles/, ''),
      },
    },
  },
});
