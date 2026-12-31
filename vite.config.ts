import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' ensures the app works cleanly on any GitHub Pages repository path
export default defineConfig({
  base: './',
  plugins: [react()],
});
