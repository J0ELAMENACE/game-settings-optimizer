import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const stripDevCsp = (): Plugin => ({
  name: 'strip-dev-csp',
  apply: 'build',
  transformIndexHtml: (html) => html.replace(' ws://localhost:5173', ''),
});

export default defineConfig({
  plugins: [react(), stripDevCsp()],
  base: './',
  server: { port: 5173, strictPort: true },
  build: { outDir: 'dist', emptyOutDir: true },
  test: { include: ['shared/**/*.test.ts', 'src/**/*.test.ts'] },
} as never);
