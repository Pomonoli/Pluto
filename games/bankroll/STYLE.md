# Bankroll — stijl

- **Sfeer**: vlak, vrolijk bordspel naar de Plato-screenshot: wit vierkant bord met een grijsblauwe onderrand, 8 × 8 vakken en een isometrische bank in het lichtblauwe midden (`#c1d4db`). Geen Plato-logo's of -assets; alle tekeningen zijn eigen vectoren in `art.js`.
- **Vakken**: effen kleur met een lichtere strook bovenaan. Vrij = prijs in de strook. Bezet = huurkaartje in de spelerskleur met witte rand. Witte huisjes tonen het bouwniveau. Lijnen hebben een lichte achtergrond en een pictogram.
- **Spelerskleuren**: rood `#fb4b35`, blauw `#1787e6`, groen `#40b92c`, geel `#ffcb2e` (met donkere tekst). Pionnen zijn witte schijven met een gekleurd hart.
- **Layout**: staand staan de spelers boven en onder het bord, liggend ernaast; jijzelf altijd linksonder. Cash is wit, vermogen staat groen tussen haakjes.
- **Midden**: tekstballon boven, daaronder de dobbelsteen en knoppen, of één witte kaart (vak, veiling, kans, ruil). Alleen de ruileditor bedekt het hele bord.
- **Knoppen**: groen = doen, grijs = overslaan, rood = verkopen; minstens 44 px hoog.
- **Beweging**: pion hupt vak voor vak, dobbelsteen rolt kort, cashverschil zweeft bij de speler. Respecteer `prefers-reduced-motion`.
