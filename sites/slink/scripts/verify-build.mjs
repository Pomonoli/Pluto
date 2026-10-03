// Controleert de gebouwde site in dist/: één H1 per pagina, lang, titel,
// beschrijving, en of elke interne link en elk anker bestaat.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
const pages = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (name.endsWith('.html')) pages.push(path);
  }
};
walk(dist);

const routeOf = (file) => '/' + relative(dist, file).replace(/index\.html$/, '').replace(/\.html$/, '');
const html = new Map(pages.map((file) => [routeOf(file), readFileSync(file, 'utf8')]));
const ids = (source) => new Set([...source.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));

const errors = [];
for (const [route, source] of html) {
  const h1 = (source.match(/<h1[\s>]/g) ?? []).length;
  if (h1 !== 1) errors.push(`${route}: ${h1} H1-elementen`);
  if (!source.includes('<html lang="nl-BE"')) errors.push(`${route}: lang ontbreekt`);
  if (!/<title>[^<]+<\/title>/.test(source)) errors.push(`${route}: titel ontbreekt`);
  if (!/<meta name="description" content="[^"]+"/.test(source)) errors.push(`${route}: description ontbreekt`);

  for (const [, href] of source.matchAll(/href="([^"]+)"/g)) {
    if (/^(https?:|mailto:|tel:)/.test(href) || href.startsWith('/_astro/') || href.startsWith('/fonts/') || href === '/favicon.svg') {
      if (href.startsWith('/') && !existsSync(join(dist, href.split('?')[0]))) errors.push(`${route}: bestand ${href} ontbreekt`);
      continue;
    }
    const [pathAndQuery, hash] = href.split('#');
    const path = pathAndQuery.split('?')[0] || route;
    const target = html.get(path);
    if (!target) {
      errors.push(`${route}: link naar onbekende route ${href}`);
      continue;
    }
    if (hash && !ids(target).has(hash)) errors.push(`${route}: anker #${hash} ontbreekt op ${path}`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`OK: ${html.size} pagina's, links, ankers en metadata gecontroleerd.`);
