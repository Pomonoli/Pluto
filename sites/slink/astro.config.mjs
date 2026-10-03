import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

// Productiedomein is nog niet bevestigd. Zet SITE_URL (in .env of de omgeving)
// pas wanneer het echte domein vastligt; zonder SITE_URL blijft de build een
// niet-indexeerbare preview zonder canonical-URL's of sitemap-items.
const env = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');
const site = env.SITE_URL || undefined;

export default defineConfig({
  site,
  trailingSlash: 'always',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
});
