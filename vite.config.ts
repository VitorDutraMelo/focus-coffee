/// <reference types="vitest/config" />
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Relative asset paths: the same build works at a domain root (Cloudflare Pages,
// the official host) or under a sub-path. BASE_PATH can override it if ever needed.
const base = process.env.BASE_PATH ?? './';

/** Writes dist/sw.js with an exact precache list and a content-based version. */
function serviceWorker(): Plugin {
  let outDir = 'dist';
  return {
    name: 'focus-coffee-sw',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir;
    },
    closeBundle() {
      const files: string[] = [];
      const walk = (dir: string) => {
        for (const f of readdirSync(dir)) {
          const p = join(dir, f);
          if (statSync(p).isDirectory()) walk(p);
          else files.push(relative(outDir, p).split('\\').join('/'));
        }
      };
      walk(outDir);
      const precache = files.filter((f) => f !== 'sw.js' && f !== 'index.html' && f !== '_headers' && f !== '_redirects' && !f.endsWith('.map') && !f.endsWith('.woff') && f !== '404.html').sort();
      const hash = createHash('sha256');
      for (const f of precache) hash.update(f).update(readFileSync(join(outDir, f)));
      const version = hash.digest('hex').slice(0, 12);
      const urls = ['./', ...precache.map((f) => `./${f}`)];
      const tpl = readFileSync('sw/sw-template.js', 'utf8');
      writeFileSync(join(outDir, 'sw.js'), tpl.replace("'__VERSION__'", JSON.stringify(version)).replace('const PRECACHE = __PRECACHE__;', `const PRECACHE = ${JSON.stringify(urls, null, 2)};`));
    },
  };
}

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), serviceWorker()],
  build: { target: 'es2020', sourcemap: false, chunkSizeWarningLimit: 800 },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
