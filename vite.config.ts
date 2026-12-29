import { defineConfig } from 'vite';

export default defineConfig({
  // Относительные пути, чтобы сборка работала из подпапки (GitHub Pages, itch.io).
  base: './',
  build: {
    // Phaser целиком весит больше стандартного порога предупреждения.
    chunkSizeWarningLimit: 2000,
  },
});
