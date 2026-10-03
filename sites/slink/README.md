# S-Link — website (v1, preview)

Nederlandstalige statische website voor S-Link, part of AB-Solid:
asbestinventarisatie, asbestattest, sloopopvolgingsplan en sloopbeheer.

Briefing, stijlgids en bronregister: [`docs/slink/`](docs/slink/).
Open publicatiepunten: [`OPLEVERLIJST.md`](OPLEVERLIJST.md).

## Stack

- [Astro](https://astro.build) 7 + TypeScript (strict), statische output
- Geen CMS, database, analytics of tracking
- Inter (SIL OFL 1.1) lokaal in `public/fonts/`, licentie ernaast
- JavaScript alleen voor het mobiele menu en het formulier

## Starten

Vereist Node.js ≥ 22.12.

```bash
npm install
npm run dev        # ontwikkelserver op http://localhost:4321
npm run verify     # typecheck + build + link-/anker-/metadatacontrole
npm run preview    # gebouwde site bekijken
```

## Configuratie

| Wat | Waar |
| --- | --- |
| Bedrijfs- en groepsgegevens, navigatie | `src/config/site.ts` |
| Diensten, keuzehulp, processtappen, FAQ, bronnen | `src/data/content.ts` |
| Design tokens en basiscomponenten | `src/styles/global.css` |

Omgevingsvariabelen (zie `.env.example`):

- `SITE_URL` — bevestigd productiedomein. Leeg = preview: geen canonical, lege sitemap.
- `PUBLIC_ALLOW_INDEXING=true` — pas bij productie; anders `noindex` en `Disallow: /`.
- `PUBLIC_FORM_ENDPOINT` — server-side verzendendpoint (POST, `FormData`). Leeg = het
  formulier meldt dat het nog niet kan verzenden en biedt ‘Open aanvraag in e-mail’ aan.
  Het formulier toont alleen succes bij een 2xx-antwoord van dat endpoint.

## Structuur

```
src/
  config/site.ts         centrale bedrijfsconfiguratie
  data/content.ts        contentdata
  layouts/BaseLayout     head, metadata, header, footer
  components/            Header, Footer, Wordmark, HeroVisual, ProcessSteps, Faq, QuoteForm, …
  pages/                 /, /asbest/, /sloopopvolging/, /over-s-link/, /contact/, /offerte/, /privacy/
scripts/verify-build.mjs controle op H1, lang, titel, beschrijving, interne links en ankers
```
