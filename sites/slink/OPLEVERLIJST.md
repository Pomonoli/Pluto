# S-Link — opleverlijst v1

Stand: 3 oktober 2026. Lokale preview is volledig reviewbaar; onderstaande punten
moeten opgelost zijn vóór de site als operationele commerciële site online gaat.

## Gemaakte pagina's

| Route | Inhoud |
| --- | --- |
| `/` | Hero, expertise (2 pijlers), keuzehulp ‘Wat gaat u doen?’, werkwijze, over, CTA |
| `/asbest/` | `#inventarisatie` (visueel/destructief, onderdelen, doelgroepen), `#asbestattest` (proces, waarschuwing), FAQ (4) |
| `/sloopopvolging/` | `#sloopopvolgingsplan`, `#sloopbeheer` (6 stappen met rollen + voetnoot), FAQ (3) met bronlinks |
| `/over-s-link/` | Specialisatie, drie principes, groepsrelatie AB-Solid |
| `/contact/` | Formulier + ‘Contact via AB-Solid’ |
| `/offerte/` | Offerteformulier, dienst vooraf ingevuld via `?dienst=` |
| `/privacy/` | Privacy op basis van de huidige werking (geen tracking, mailto-alternatief) |
| `/404` | Foutpagina |

## Gecontroleerd

- `astro check`: 0 fouten/waarschuwingen. `astro build`: 8 pagina's.
- `scripts/verify-build.mjs`: één H1 per pagina, `lang="nl-BE"`, titel/beschrijving, alle interne links en ankers bestaan.
- Browser (Chromium) op 360, 768 en 1440 px voor alle pagina's: geen horizontale overflow, geen consolefouten.
- Toetsenbord: skip-link, menuknop (`aria-expanded`), focus naar eerste link, Escape sluit en zet focus terug; zonder JavaScript blijft de navigatie zichtbaar.
- Ankers vallen onder de sticky header (scroll-margin).
- Formulier: prefill uit querystring (ongeldige waarde genegeerd, aanpasbaar), foutsamenvatting met focus, foutmelding per veld met `aria-invalid`, e-mailvalidatie.
- Zonder endpoint: zichtbare melding ‘kan nog niet verzenden’, knop ‘Open aanvraag in e-mail’, status zegt expliciet dat de aanvraag nog niet verstuurd is.
- Met test-endpoint: HTTP 500 → foutmelding, gegevens blijven staan; HTTP 200 → succes en formulier leeg.
- Contrast van gebruikte kleurparen ≥ 4,5:1 (ink op turquoise, teal-dark op wit/paper/teal-light, muted op paper, wit op ink).
- Preview: `noindex, nofollow`, `robots.txt` met `Disallow: /`, geen canonical, geen structured data.

## Beperkingen tijdens deze ronde

- **Bronnen niet opnieuw te raadplegen**: ovam.vlaanderen.be, vlaanderen.be en tracimat.be waren vanuit de bouwomgeving niet bereikbaar. De inhoud volgt strikt het bronregister (`docs/slink/SLINK_CONTENT_SOURCES.md`, gelezen 3 oktober 2026). Controleer vóór publicatie vooral de SOP-drempels in de FAQ en de omschrijving van het attestproces.
- **FOD Werkgelegenheid** niet geverifieerd: geen federale wetsartikelen, deadlines of algemene werkgeversverplichting opgenomen.
- **‘AsbestCompanion’** als inspiratiebron kon niet gevonden worden (geen zoekresultaat, domeinen niet bereikbaar). De vormgeving volgt de goedgekeurde stijlgids. Graag een link of screenshot om eventueel bij te sturen.
- Geen VME-deadline op de site geplaatst (bron en nieuws spreken elkaar tegen).

## Open publicatiepunten

- [ ] Officieel S-Link-logo (+ eventuele groepslogoversie) en gebruiksrechten → vervangt het typografische woordmerk (`Wordmark.astro`) en de tijdelijke favicon.
- [ ] Goedgekeurde projectfoto’s (4:3): deskundige bij inspectie/staalname, materiaaldetail of gebouw. Vervangt de geometrische hero (`HeroVisual.astro`). Daarna eventueel een Open Graph-afbeelding.
- [ ] Eigen S-Link-contactpersoon, e-mail, telefoon, vestiging → `src/config/site.ts` (`ownContact`). Nu enkel ‘Contact via AB-Solid’.
- [ ] Juridische exploitant, ondernemingsnummer, privacyverantwoordelijke → `legalEntity` + privacypagina.
- [ ] Productiedomein → `SITE_URL`; daarna `PUBLIC_ALLOW_INDEXING=true` en eventueel structured data met bevestigde gegevens.
- [ ] Verzendkoppeling: server-side endpoint met servervalidatie, spambeperking (het formulier stuurt een honeypotveld `website` mee), veilige mailconfiguratie en ontvanger van aanvragen → `PUBLIC_FORM_ENDPOINT`.
- [ ] Formulierinrichting in privacytekst: verwerkers, bewaartermijn, ontvangers, operationele opvolging.
- [ ] Certificering/registratie van de asbestdeskundige, alleen indien als bewijs te tonen.
- [ ] Referenties/projecten alleen met goedgekeurde dossiers en toestemming voor klantnamen.
- [ ] Hosting kiezen (statische output in `dist/`) en de juiste 404-afhandeling instellen.
- [ ] `npm audit` meldt een kwetsbaarheid in `http-cache-semantics` (transitieve dependency van Astro, alleen build/dev); opvolgen bij een Astro-update.
