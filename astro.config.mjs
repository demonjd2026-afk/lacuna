import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { defineConfig, sessionDrivers } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

/** Gives every page a content policy: only this site's files, and only the inline scripts we built, can run. */
const contentPolicy = {
  name: 'content-policy',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const root = fileURLToPath(dir);
      for (const f of (await readdir(root, { recursive: true })).filter((x) => x.endsWith('.html'))) {
        const html = await readFile(root + f, 'utf8');
        const hashes = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
        const csp = ["default-src 'self'", `script-src 'self' 'wasm-unsafe-eval' ${[...new Set(hashes)].join(' ')}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:", "connect-src 'self' data: blob:", "worker-src 'self' blob:", "object-src 'none'", "base-uri 'none'", "form-action 'self'"].join('; ');
        await writeFile(root + f, html.replace('<meta charset="utf-8">', `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}">`));
      }
    },
  },
};

export default defineConfig({
  site: process.env.SITE_URL || 'https://lacuna.jayanthdolai.workers.dev',
  output: 'static',
  integrations: [contentPolicy],
  adapter: cloudflare({ imageService: 'passthrough', remoteBindings: false }),
  session: { driver: sessionDrivers.memory() },
  devToolbar: { enabled: false },
});
