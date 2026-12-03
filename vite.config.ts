import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { proxy: { '/multiplayer': { target: 'ws://127.0.0.1:2567', ws: true } } },
});
