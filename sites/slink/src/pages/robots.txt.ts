import type { APIRoute } from 'astro';
import { deployment } from '../config/site';

// Preview: alles uitsluiten. Productie: alleen met bevestigd domein en expliciete vlag.
export const GET: APIRoute = () => {
  const body = deployment.allowIndexing
    ? `User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', deployment.siteUrl).href}\n`
    : 'User-agent: *\nDisallow: /\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
