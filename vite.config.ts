import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { devvit } from '@devvit/start/vite';

export default defineConfig({
  plugins: [
    tailwindcss(),
    // Content-hashed file names: each release gets new URLs, so Reddit and browsers can't serve a stale cached copy.
    devvit({
      client: {
        build: {
          rollupOptions: {
            output: {
              entryFileNames: '[name]-[hash].js',
              chunkFileNames: '[name]-[hash].js',
              assetFileNames: '[name]-[hash][extname]',
              sourcemapFileNames: '[name]-[hash].js.map',
            },
          },
        },
      },
    }),
  ],
  build: {
    rollupOptions: {
      input: {
        splash: 'src/client/splash.html',
        game: 'src/client/game.html',
      },
    },
  },
});
