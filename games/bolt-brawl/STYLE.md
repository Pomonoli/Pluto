# Bolt Brawl — stijl

- **Sfeer**: glanzende speelgoedbots in een kleurrijke zijaanzicht-arena. Alles is vectorcanvas: bots, wapens en power-ups in `art.js`, het decor in `scenery.js`. Geen losse sprites of externe fonts.
- **Vormtaal**: hoekige pantserplaten met verticale verlopen en een inktlijn (`#14161f`, 2 px). Elke bot heeft een eigen silhouet: Bunker rupsbanden en olijfgroen, Pixel poten en oranje-wit, Rakker wielen en groen-geel, Schaar krabpoten en paars.
- **Gezicht**: het scherm in elke bot gloeit in de spelerskleur en toont ogen (rustig, boos, geraakt, blij, bevroren). De eigen bot heeft een witte omlijning, de andere een rand in hun spelerskleur.
- **Spelerskleuren**: `#3ea6ff`, `#ff5d52`, `#ffc83d`, `#53d882`. Gebruik ze voor naam, scherm, rand en minimap, nooit voor de bepantsering.
- **Licht**: warm licht van linksboven en schaduw rechtsonder op elke bot en elk platform; van onderaf een zweem van de arenakleur. Schade geeft schroeiplekken. Het gezichtsscherm blijft buiten de belichting.
- **Arena's**: jungle (teal, lichtstralen, waterval, gras op aarde), ijs (blauw, noorderlicht, sneeuwbergen, ijspegels), vulkaan (donkerrood, lavastromen, basalt), neon (paars, maan, wolkenkrabbers, cyaan lichtlijn). Bouw diepte op in lagen met nevel ertussen, met rustige sfeerdeeltjes ervoor. Platformranden contrasteren altijd met de achtergrond. Teleporters zijn groene lichtstralen.
- **HUD**: donker blauwgrijs metaal (`#232734`, rand `#474e63`), rode vuurknop, blauwe bevestigknop (`#1787e6`). Namen, HP en schade staan in schermpixels zodat ze op elk formaat leesbaar blijven.
- **Layout**: liggend staat het wapenpaneel rechts en past de hele arena in beeld. Staand staat het onderaan, volgt de camera de actie en toont de minimap het geheel.
- **Beweging**: alles voelt zwaar. Bots remmen in de lucht, veren in bij de landing en stuiteren niet na. Ontploffing: korte flits, ring, vuur dat naar rook verkleurt, brokstukken en een brandplek; lichte schermtrilling. Respecteer `prefers-reduced-motion`.
