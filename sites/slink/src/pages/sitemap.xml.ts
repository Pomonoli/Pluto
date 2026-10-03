import type { APIRoute } from 'astro';
import { deployment } from '../config/site';

const routes = ['/', '/asbest/', '/sloopopvolging/', '/over-s-link/', '/contact/', '/offerte/', '/privacy/'];

// Zonder bevestigd domein bevat de sitemap geen URL's (geen verzonnen domein).
export const GET: APIRoute = () => {
  const urls = deployment.siteUrl
    ? routes.map((path) => `  <url><loc>${new URL(path, deployment.siteUrl).href}</loc></url>`).join('\n')
    : '';
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
