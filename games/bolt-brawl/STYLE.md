# Bolt Brawl — stijl

- **Sfeer**: glanzende speelgoedbots in een kleurrijke zijaanzicht-arena. Alles is vectorcanvas in `art.js`; geen losse sprites of externe fonts.
- **Vormtaal**: hoekige pantserplaten met verticale verlopen en een inktlijn (`#14161f`, 2 px). Elke bot heeft een eigen silhouet: Bunker rupsbanden en olijfgroen, Pixel poten en oranje-wit, Rakker wielen en groen-geel, Schaar krabpoten en paars.
- **Gezicht**: het scherm in elke bot gloeit in de spelerskleur en toont ogen (rustig, boos, geraakt, blij, bevroren). De eigen bot heeft een witte omlijning.
- **Spelerskleuren**: `#3ea6ff`, `#ff5d52`, `#ffc83d`, `#53d882`. Gebruik ze voor naam, scherm en minimap, nooit voor de bepantsering.
- **Arena's**: jungle (teal, gras op aarde), ijs (blauw, sneeuwrand, ijspegels), vulkaan (donkerrood, gloeiende scheuren), neon (paars, cyaan lichtlijn). Platformranden contrasteren altijd met de achtergrond. Teleporters zijn groene lichtstralen.
- **HUD**: donker blauwgrijs metaal (`#232734`, rand `#474e63`), rode vuurknop, blauwe bevestigknop (`#1787e6`). Namen, HP en schade staan in schermpixels zodat ze op elk formaat leesbaar blijven.
- **Layout**: liggend staat het wapenpaneel rechts en past de hele arena in beeld. Staand staat het onderaan, volgt de camera de actie en toont de minimap het geheel.
- **Beweging**: korte flits, ring, vonken en rook per ontploffing; lichte schermtrilling. Respecteer `prefers-reduced-motion`.
