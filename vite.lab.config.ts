// Dev server for the Design Lab only; the devvit plugin refuses `vite serve`.
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({ plugins: [tailwindcss()] });
