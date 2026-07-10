import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const APP = process.env.APP || 'customer';

const configs = {
  customer: { root: 'src/customer', port: 3000, title: 'مزاجيك' },
  store:    { root: 'src/store',    port: 3001, title: 'مزاجيك — المتجر' },
  driver:   { root: 'src/driver',   port: 3002, title: 'مزاجيك — السائق' },
  admin:    { root: 'src/admin',    port: 3003, title: 'مزاجيك — الإدارة' },
};

const cfg = configs[APP] || configs.customer;

export default defineConfig({
  plugins: [react()],
  root: cfg.root,
  publicDir: '../../public',
  server: { port: cfg.port },
  build: { outDir: `../../dist/${APP}` },
});