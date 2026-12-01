import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { devvit } from '@devvit/start/vite';

export default defineConfig({
  plugins: [
    tailwindcss(),
    devvit(),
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
