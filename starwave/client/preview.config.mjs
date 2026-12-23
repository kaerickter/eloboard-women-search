import {defineConfig} from 'vite';
import tailwind from '@tailwindcss/postcss';
import {fileURLToPath} from 'node:url';
export default defineConfig({
  base:'/starwave/',
  resolve:{alias:{'@':fileURLToPath(new URL('.',import.meta.url))}},
  css:{postcss:{plugins:[tailwind()]}},
  build:{outDir:'../dist',copyPublicDir:false},
});
