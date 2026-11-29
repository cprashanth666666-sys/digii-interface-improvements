import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

// The project page is built by Vite + Tailwind. The prototype is copied to public/prototype/
// by scripts/copy-prototype.mjs and served unchanged.
export default defineConfig({
  plugins: [tailwindcss()],
  build: { outDir: 'dist', emptyOutDir: true }
});
