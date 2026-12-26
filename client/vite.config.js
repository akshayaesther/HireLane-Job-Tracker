import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The API only accepts requests from CLIENT_URL (http://localhost:5173), so never drift to another port.
  server: { port: 5173, strictPort: true },
});
