import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // Keep the patrika artwork as real files (never base64-inlined) so it can be cached.
    assetsInlineLimit: 0,
  },
});
