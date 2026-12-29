import { defineConfig, sessionDrivers } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
export default defineConfig({
  site: process.env.SITE_URL || 'https://lacuna.jayanthdolai.workers.dev',
  output: 'static',
  adapter: cloudflare({ imageService: 'passthrough' }),
  session: { driver: sessionDrivers.memory() },
  devToolbar: { enabled: false },
});
