# S-Link — stijlgids v1.0

Goedgekeurde ontwerprichting, 3 oktober 2026.

## Karakter

AB-Solid-familie, moderne uitvoering voor een gespecialiseerd studiebureau. Technisch, rustig, professioneel. Veel witruimte, krachtige typografie, één turquoise accent. De dunne verbindingslijn verwijst naar de schakel tussen terrein, dossier en resultaat.

Deze gids legt een nieuwe website-uitwerking vast. De hexwaarden zijn gekozen ontwerpwaarden en niet als officiële AB-Solid-brandtokens gemeten. Officiële logo-assets blijven gezaghebbend voor het logo.

## Kleurensysteem

| Token | Hex | Toepassing |
| --- | --- | --- |
| ink | #25282A | Koppen, bodytekst, donker vlak |
| teal | #39BFC1 | Accentlijnen, vlakken, primaire CTA met donkere tekst |
| teal-dark | #14787A | Links en accenttekst op lichte achtergrond |
| teal-light | #EAF7F7 | Subtiele kaarten en secties |
| paper | #F7F7F5 | Basisachtergrond |
| white | #FFFFFF | Kaarten en contrast |
| muted | #596166 | Secundaire tekst |
| border | #D9DEDF | Decoratieve scheidingen |
| control-border | #7A8588 | Invoervelden |
| error | #A12424 | Alleen foutmelding |

Gebruik geen witte kleine tekst op #39BFC1 en geen lichtturquoise bodytekst op wit. Donkere tekst op turquoise knoppen. Gebruik teal-dark voor links op lichte vlakken. Controleer elk concreet kleurpaar. De lichte border is geen focusindicator of enige begrenzing van inputs.

```css
:root {
  --color-ink: #25282A;
  --color-teal: #39BFC1;
  --color-teal-dark: #14787A;
  --color-teal-light: #EAF7F7;
  --color-paper: #F7F7F5;
  --color-white: #FFFFFF;
  --color-muted: #596166;
  --color-border: #D9DEDF;
  --color-control-border: #7A8588;
  --color-error: #A12424;
  --font-sans: Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --radius-card: 6px;
  --radius-button: 4px;
  --container: 1200px;
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-7: 48px;
  --space-8: 64px;
  --space-9: 96px;
  --space-10: 128px;
}
```

Geen extra pijlerkleuren, gradients of glassmorphism. Functionele foutkleur blijft beperkt tot foutstatussen.

## Typografie

Inter: 400 voor body, 500 voor toelichting, 600 voor knoppen/labels, 700–800 voor koppen. Geen externe fontverzoeken nodig. Fontlicentie bewaren als font wordt meegeleverd.

Hero: clamp(2.5rem, 5.5vw, 5rem), regelhoogte 1.04, letterafstand circa -0.035em. H2: clamp(1.875rem, 3.5vw, 3rem), regelhoogte 1.12. H3: 1.4–1.65rem. Body: 1rem–1.125rem, regelhoogte 1.6. Labels: 0.75–0.8125rem, 600, uppercase, 0.08em tracking.

Bodykolommen maximaal circa 65 tekens breed. Maximaal drie tekstregels per teaser waar mogelijk. Uppercase vooral hero en kleine labels; langere titels in normale schrijfwijze.

## Logo en merknaam

Gebruik het officiële S-Link-logo indien geleverd en toegestaan. Tot dan een zuiver typografisch ‘S-Link’ met klein ‘PART OF AB-SOLID’ eronder. Geen nagetekend groepslogo of zelfgemaakte certificeringsbadges. Logo is link naar home met toegankelijke naam.

## Grid en ruimte

Container maximaal 1200 px, gecentreerd. Horizontale padding 20 px mobiel, 32 px tablet, 48 px desktop. Secties circa 64 px mobiel en 96–128 px desktop. Tweedelige hero op desktop: circa 48/52, gap 48 px. Diensten in twee evenwaardige kolommen. Geen krappe gestapelde dashboardkaarten.

Breakpoints als richtlijn: 640 px en 1024 px; laat inhoud bepalen wanneer navigatie moet inklappen. Mobiel: één kolom, hero eerst tekst dan beeld, dienstkeuze eventueel twee kolommen als labels passen. Lange processen verticaal, nooit horizontaal scrollen voor kerninhoud.

## Componenten

### Header

Lichte achtergrond, dunne scheidingslijn, woordmerk links en compacte navigatie rechts. Hoogte circa 88 px desktop, 72 px mobiel. Offerteknop prominent. Mobiel een echte menuknop met aria-expanded, focusgedrag en sluitmogelijkheid. Een sticky header mag anchors of focus niet afdekken; gebruik scroll-margin.

### Knoppen en links

Primair: turquoise vlak, ink tekst, 600, 4 px radius, minimale hoogte 48 px, padding 14/22 px. Hover licht donkerder turquoise met voldoende contrast. Secundair: transparant, ink border en tekst. Tekstlinks teal-dark, onderstreept in lopende tekst; pijl alleen decoratief.

Zichtbare focusring die op de gebruikte achtergrond contrasteert, bijvoorbeeld teal-dark met offset op lichte vlakken en white op donker. Hover is nooit de enige aanwijzing. Klikvlak minstens 44 × 44 px waar mogelijk.

### Expertiseblokken

Nummer 01/02, klein label, dienstnamen, korte uitleg en één duidelijke link. Dunne lijn of rustige border, maximaal 6 px radius. Geen pill badges, zwevende schaduwen of felle gekleurde icooncirkels. Een subtiele achtergrondwissel op hover volstaat.

### Situatiekeuze

Vier eenvoudige kaarten met duidelijke werkwoorden. Icons alleen als ze begrip ondersteunen, lijnstijl 1.5–2 px, circa 24 px. Gebruik tekst als primaire informatiedrager. Gehele kaart als één link; geen geneste knoppen.

### Proces

Genummerde stappen met turquoise verbindingslijn. Toelichting in ink/muted. Desktop maximaal drie stappen per rij; zes stappen kunnen in twee rijen of een verticale lijst. Mobiel volledig verticaal. Lijn decoratief, inhoud blijft zonder lijn begrijpelijk. Rollen S-Link/Tracimat/aannemer in gewone tekst noemen.

### Formulier

Echte labels boven inputs, duidelijke vereiste velden, geen labels uitsluitend in placeholders. Velden minimaal 48 px hoog; tekstvak circa 140 px. Inputborder control-border. Fouttekst bij het veld plus samenvatting indien nodig. Loadingstatus en feedback met passende live region. Contactgegevens nooit als vervanging van labels.

### FAQ

Maximaal vier tot vijf vragen per dienstpagina. Native details/summary of toegankelijke accordion. Vraag zichtbaar, antwoord kort. Geen decoratieve animaties of verborgen kerninformatie.

### Footer en CTA-sectie

Eén donkere afsluitende sectie met white tekst en turquoise CTA. Footer compact, duidelijk groepsverband en echte contactlinks. Geen drukke kolommen, logo-wall of newsletterformulier.

## Fotografie en assets

Voorkeur: echte deskundige bij inspectie, staalname, materiaaldetail, plan/tablet op de werf, gebouw of selectieve ontmanteling. Technisch en natuurlijk, zonder overdreven filters. Gebruik geen asbestverwijderaars als hoofdbeeld: S-Link onderzoekt en begeleidt.

Bestaande AB-Solid-foto's zijn inspiratie, geen automatisch vrijgegeven assets. Alleen lokale bestanden gebruiken met toestemming/licentie. Geen hotlinks naar LinkedIn of AB-Solid. Als assets ontbreken, gebruik verzorgde abstracte lijnen en materiaalvlakken en noteer welke foto later nodig is. Geen nepteam of fictief projectbeeld presenteren als eigen werk.

Foto's circa 4:3, rustige compositie, object-fit cover zonder het onderwerp te snijden. Informerende alttekst voor inhoudelijke beelden; lege alt voor decoratie.

## Beweging en algemene regels

Subtiele hover/focusovergang 120–180 ms. Geen parallax, autoplay, carrousels of introanimatie. Respecteer prefers-reduced-motion. Geen groene blaadjes of gevarensymbolen als generieke huisstijl. ‘Keep it simple’ geldt voor schermen én interacties.
