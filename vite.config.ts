import fs from 'fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

function scanPublicMusicDir(): string[] {
  const dir = path.resolve(import.meta.dirname, 'public', 'music');
  try {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir).filter((f) => /\.(ogg|mp3)$/i.test(f));
  } catch {
    return [];
  }
}

export default defineConfig(() => {
  const availableMusicFiles = scanPublicMusicDir();
  const isCrazyGamesBuild = process.env.CRAZYGAMES_BUILD === '1';
  return {
    base: './',
    define: {
      __AVAILABLE_MUSIC_FILES__: JSON.stringify(availableMusicFiles),
      __CRAZYGAMES_SITELOCK__: JSON.stringify(isCrazyGamesBuild),
    },
    build: {
      outDir: isCrazyGamesBuild ? 'dist-crazygames' : 'dist',
    },
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
