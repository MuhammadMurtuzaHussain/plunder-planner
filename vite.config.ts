import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the build also works from a sub-path such as GitHub Pages.
// Two pages: the planner, and the personal luck page friends are sent to.
export default defineConfig({ base: './', plugins: [react()], build: { rollupOptions: { input: { main: 'index.html', luck: 'luck/index.html' } } } });
