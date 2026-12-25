# Pluto

Dit bestand bevat de canonieke repositorybrede instructies voor Codex en Claude Code.

## Scope

- Voor game-specifieke wijzigingen: begin in `games/<game>/` en wijzig gedeelde platformcode alleen als dat noodzakelijk is.
- Vermijd unrelated refactors en wijzigingen buiten de gevraagde scope.
- Lees `ARCHITECTURE.md` alleen wanneer de wijziging gedeelde infrastructuur raakt of de juiste locatie onduidelijk is.
- Als een GitHub issue de taak beschrijft, geldt die issue als functionele requirements; leid dezelfde requirements niet opnieuw af tenzij de code of issue tegenstrijdig is.

## Game-specifieke visuele stijl

- Bij UI- of visuele wijzigingen in een game: lees eerst `games/<game>/STYLE.md` en volg die als canonieke, compacte samenvatting van de gewenste stijl.
- Is `STYLE.md` leeg, behoud dan de bestaande visuele taal van de game en de expliciete requirements van de taak; verzin geen nieuw designsysteem.
- Raadpleeg een moodboard of andere visuele referentie in de gamemap alleen wanneer extra visuele context nodig is. `STYLE.md` blijft de primaire Codex-referentie.
- Voor zuiver logische/server-side wijzigingen hoeft `STYLE.md` niet geladen te worden.
- Wanneer een moodboard wordt toegevoegd of gewijzigd, werk `STYLE.md` mee bij en houd het kort, concreet en implementatiegericht.

## Release- en versioneringsregels

Bij **elke wijziging aan Pluto die naar GitHub gaat**, gelden onderstaande
versioneringsregels. Dit geldt voor elke commit/PR die als "release" naar de
main-tak gaat, niet voor losse experimenten of werk-in-uitvoering-branches.

### Versiebump kiezen

Huidig versienummer staat in `package.json` (`major.minor.patch`).

- **Patch** (`1.2.3 → 1.2.4`): kleine fixes en kleine wijzigingen.
- **Minor** (`1.2.3 → 1.3.0`): grote features of een nieuwe game.
- **Major** (`1.2.3 → 2.0.0`): grote architectuurwijzigingen of breaking changes.

### Bij elke release bijwerken

Alle versiereferenties in Pluto moeten gelijk lopen met het nieuwe
versienummer:

- `package.json` (`version`)
- `package-lock.json` (beide `version`-velden: root en het `""`-package)
- `server.js` (de opstart-`console.log` met `Pluto vX.Y.Z`)
- `public/app.js` (`?v=X.Y.Z`-querystrings)
- `public/index.html` (alle `?v=X.Y.Z`-querystrings)
- `public/service-worker.js` (de `CACHE`-constante `pluto-vX.Y.Z` én de
  `?v=X.Y.Z`-querystrings in `OFFLINE_SHELL`)

Daarnaast altijd:

- **CHANGELOG.md**: voeg bovenaan een nieuwe `## vX.Y.Z — <titel>`-sectie toe
  met bullets die de wijziging beschrijven. Bestaande secties blijven
  **volledig en ongewijzigd** staan — dit is de plek waar de complete
  geschiedenis (inclusief elke tussenliggende patchversie) bewaard blijft.
- **README.md**: werk de "Nieuw in versie …"-sectie op de GitHub-frontpage bij
  (zie hieronder voor welke versies daar mogen staan).
- **src/updates.js**: voeg alle wijzigingen toe die voor gebruikers zichtbaar
  of relevant zijn. Gebruik uitsluitend de categorieën `games`, `features` en
  `improvements`. De PWA groepeert hiermee automatisch alle wijzigingen sinds
  de laatst geziene versie. Interne refactors zonder zichtbaar effect hoeven
  geen popup-item te krijgen.

Als de wijziging een nieuwe game toevoegt of de speltabel in README.md
verandert, werk die tabel ook bij.

### Wat README.md mag tonen

De frontpage (README.md) toont **maximaal drie** "Nieuw in versie …"-secties,
in deze volgorde:

1. de huidige versie (bv. "Nieuw in versie 1.2.3");
2. de laatste `.0`-versie van dezelfde minorreeks (bv. "Nieuw in versie 1.2.0");
3. de laatste `.0.0`-versie van dezelfde majorreeks (bv. "Nieuw in versie 1.0.0").

Vallen twee van deze drie samen (bijvoorbeeld omdat de huidige versie zelf al
een `X.Y.0`-release is), dan toon je die versie maar één keer — geen
duplicaten.

Toon **geen** andere tussenliggende patch- of minorversies op de frontpage
(dus geen "1.2.2", "1.2.1", "1.1.5", oudere "1.1.0" enzovoort), ook al stonden
die daar in een eerdere release nog wel. Die blijven volledig terug te vinden
in CHANGELOG.md — pas dus bij elke release de bestaande README-secties aan in
plaats van er alleen maar één toe te voegen.

## Gericht testen

- Gebruik standaard één keer `npm run check` (syntax plus relevante tests), of
  `npm test` als syntax al afzonderlijk gecontroleerd is. Deze commando's
  bepalen zelf de relevante scope; draai daarna niet nog eens dezelfde tests
  met `node --test` of de volledige suite.
- Een wijziging in één game vraagt de tests van die game plus algemene
  integratiechecks. Test relevante NPC-logica, scoring en beurtverloop bij
  logische wijzigingen; controleer het scherm bij visuele wijzigingen.
- De runner selecteert automatisch breder bij gedeelde infrastructuur,
  registry/loader, sockets, rooms, auth, dependencies, templates en globale UI.
  Gebruik `npm run check:all` voor een expliciete brede releasecontrole of
  als je concrete impact kent die de automatische selectie mist.
- `npm test -- --game <mapnaam>` begrenst de scope expliciet; gebruik dit
  alleen voor geïsoleerd gamewerk. `--base <ref>` selecteert branchwijzigingen;
  `--list` toont de selectie zonder tests te draaien.
- Bewaar bestaande regressietests. Voeg alleen tests toe die betekenisvol
  gedrag of een concrete fout bewaken, geen tests die enkel de implementatie
  overschrijven. Plaats gametests volgens de naamconventie in README.md.
- Een nieuwe game krijgt eigen gerichte tests; andere games hoeven geen
  volledige functionele hertest. De algemene checks bewaken laden,
  manifests, HTTP-assets, accounts, lobby en roomintegratie.
- Rapporteer kort welke scope is gecontroleerd en eventuele fouten.

## Live deployment via Homelab MCP

1. Test de wijziging, push naar `Pomonoli/Pluto` op main en controleer de volledige commit-SHA op GitHub. Gebruik nooit de Homelab-spiegel als deploymentbron.
2. Controleer `inspect_source_application(target="pluto", probe=true)`. Noteer huidige SHA, origin en gezondheid. Stop bij ontbrekende registratie, drift, herstel in behandeling of een onbekende actieve versie. Een eenmalige overname mag starten met commit null als frozen_service klopt, image_verified waar is en het lokale profiel met het oorspronkelijke image gecontroleerd is. Leg dan ook het image-ID vast. Controleer voor datamigraties een herstelbare back-up.
3. Gebruik per actie een nieuwe UUID met `propose_admin_batch`, één stap op target `pluto`. Controleer het plan en de autorisatie, voer het vrijgegeven plan uit met `execute_approved_batch` en volg `admin_batch_status` tot voltooiing. Respecteer lokale goedkeuring. Controleer bij time-out eerst de bestaande UUID.
4. Gebruik `app_git_fetch` met repository `Pomonoli/Pluto`, branch main en commit (40 hex). Controleer staged bron, SHA en bouwrecept. Gebruik dan `app_git_deploy` met alleen die commit. Behoud instellingen, mounts, poorten en tunnel.
5. Herhaal de probe. Controleer image_verified, current.commit, buildresultaat, ongewijzigde origin, draaiende `minigames`, gezondheid en HTTP. Test de gewijzigde functie via de bestaande route. Rapporteer commit en controles afzonderlijk.
6. Controleer bij fouten eerst automatisch herstel. Gebruik bij een onderbroken activatie of een defecte nieuwe versie met bevestigde herstelversie `app_git_rollback` met lege parameters. Verifieer opnieuw de oorspronkelijke SHA of het vastgelegde baseline-image en gezondheid. Rollback herstelt geen data of schema.

Behoud ./data op /app/data, poort 3000 en de bestaande tunnel. Controleer https://pluto.jton.be/health en de spelcatalogus. Vergelijk bij de eerste overname de live werkboom met GitHub en controleer lokale afwijkingen vóór vervanging.
