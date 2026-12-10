import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(({mode}) => {
  const env=loadEnv(mode,process.cwd(),'');
  const target=env.ESHOP_BACKEND_URL || 'http://localhost:4000';
  const proxy={'/api':{target,changeOrigin:true},'/uploads':{target,changeOrigin:true}};
  return {plugins:[react()],server:{port:5173,strictPort:true,proxy},preview:{port:4173,proxy}};
});
