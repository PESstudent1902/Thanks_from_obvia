import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function audioManifestPlugin(): Plugin {
  const virtualId = 'virtual:audio-tracks';
  const resolvedId = '\0' + virtualId;

  return {
    name: 'obvia-audio-manifest',
    resolveId(id) {
      if (id === virtualId) return resolvedId;
      return undefined;
    },
    load(id) {
      if (id === resolvedId) {
        const root = process.cwd();
        const hasBed = existsSync(resolve(root, 'public/audio/bed.mp3'));
        const hasSpecial = existsSync(resolve(root, 'public/audio/yash.mp3'));
        const vaultPath = resolve(root, 'public/vault.json');
        const vaultHash = existsSync(vaultPath)
          ? createHash('sha256').update(readFileSync(vaultPath)).digest('hex').slice(0, 12)
          : '0';
        return `export const AUDIO_TRACKS = ${JSON.stringify({ hasBed, hasSpecial })};\nexport const VAULT_VERSION = ${JSON.stringify(vaultHash)};`;
      }
      return undefined;
    },
  };
}

export default defineConfig({
  plugins: [react(), audioManifestPlugin()],
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const norm = id.replace(/\\/g, '/');
          if (norm.includes('node_modules/three/')) {
            return 'three-core';
          }
          if (norm.includes('@react-three') || norm.includes('postprocessing')) {
            return 'r3f-fx';
          }
          if (norm.includes('node_modules/gsap')) {
            return 'gsap-vendor';
          }
          return undefined;
        },
      },
    },
  },
});
