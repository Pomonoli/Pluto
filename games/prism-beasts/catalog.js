const damage = (amount) => ({ type: 'damage', amount });
const elements = ['Fire', 'Earth', 'Water', 'Electric', 'Psychic'];
// IDs stay stable across releases. Each entry describes one family, including its animation.
// The stage index also determines the sprite suffix. Branches may override tile and cost.
function family(id, tile, cost, names, attack, glyph, path, skills, branches) {
  return { id, tile, element: elements[tile], cost, names, attack, glyph, path, skills, branches };
}
const families = [
  family(0, 0, 8, ['Vonkstaart', 'Vlamstaart'], 'Vuurstaartzuil', '☄', 'column', [
    [
      { type: 'damage', amount: 20 },
      { type: 'removeTiles', width: 1, height: 5 },
    ],
    [
      { type: 'damage', amount: 25 },
      { type: 'removeTiles', width: 2, height: 5 },
    ],
  ]),
  family(1, 1, 6, ['Mosbol', 'Moswachter'], 'Mosomhelzing', '✚', 'bloom', [
    [
      { type: 'damage', amount: 10 },
      { type: 'heal', amount: 10 },
    ],
    [
      { type: 'damage', amount: 15 },
      { type: 'heal', amount: 15 },
    ],
  ]),
  family(2, 2, 6, ['Rimpel', 'Getijvlerk'], 'Getijroep', '≋', 'wave', [
    [
      { type: 'damage', amount: 10 },
      { type: 'convertTiles', element: 2, amount: 3 },
    ],
    [
      { type: 'damage', amount: 20 },
      { type: 'convertTiles', element: 2, amount: 3 },
    ],
  ]),
  family(3, 3, 4, ['Flitskever', 'Donderschaar'], 'Dondersnede', 'ϟ', 'fork', [
    [
      { type: 'damage', amount: 5 },
      { type: 'removeTiles', width: 2, height: 2 },
    ],
    [
      { type: 'damage', amount: 10 },
      { type: 'removeTiles', width: 3, height: 2 },
    ],
  ]),
  family(4, 4, 6, ['Sterstof', 'Sterrenrover'], 'Sterrenroof', '✦', 'siphon', [
    [
      { type: 'damage', amount: 10 },
      { type: 'drainMana', amount: 2 },
    ],
    [
      { type: 'damage', amount: 15 },
      { type: 'drainMana', amount: 3 },
    ],
  ]),
  family(5, 3, 7, ['Flitspoot', 'Sprongvolt'], 'Bliksemsprong', '➤', 'leap', [
    [
      { type: 'damage', amount: 15 },
      { type: 'tempo', amount: 1, turns: 1 },
    ],
    [
      { type: 'damage', amount: 20 },
      { type: 'tempo', amount: 1, turns: 2 },
    ],
  ]),
  family(6, 0, 4, ['Sinteltik', 'Schroeischaar'], 'Sintelklem', '✖', 'pinch', [
    [
      { type: 'damage', amount: 5 },
      { type: 'block', moves: 3 },
    ],
    [
      { type: 'damage', amount: 15 },
      { type: 'block', moves: 3 },
    ],
  ]),
  family(7, 4, 7, ['Schemermask', 'Nachtgrijp'], 'Nachtroof', '☾', 'siphon', [
    [
      { type: 'damage', amount: 10 },
      { type: 'steal', amount: 1 },
    ],
    [
      { type: 'damage', amount: 15 },
      { type: 'steal', amount: 2 },
    ],
  ]),
  family(8, 1, 6, ['Bramstekel', 'Bessenbast'], 'Bramenstoot', '✤', 'bloom', [
    [
      { type: 'damage', amount: 10 },
      { type: 'berries', amount: 1 },
    ],
    [
      { type: 'damage', amount: 20 },
      { type: 'berries', amount: 3 },
    ],
  ]),
  family(9, 2, 9, ['IJsvin', 'Kraakgolf'], 'IJsbreuk', '❄', 'column', [
    [
      { type: 'damage', amount: 30 },
      { type: 'tempo', amount: -1, turns: 1 },
    ],
    [
      { type: 'damage', amount: 40 },
      { type: 'tempo', amount: -1, turns: 2 },
    ],
  ]),
  family(10, 1, 6, ['Dauwkalf', 'Lentekroon'], 'Lentedauw', '❀', 'bloom', [
    [
      { type: 'damage', amount: 5 },
      { type: 'regen', amount: 5, turns: 3 },
    ],
    [
      { type: 'damage', amount: 10 },
      { type: 'regen', amount: 10, turns: 2 },
    ],
  ]),
  family(11, 0, 7, ['Gloeivink', 'Zonneveer'], 'Zonnezang', '☀', 'orbit', [
    [
      { type: 'damage', amount: 10 },
      { type: 'partner', amount: 2 },
    ],
    [
      { type: 'damage', amount: 20 },
      { type: 'partner', amount: 3 },
    ],
  ]),
  family(12, 3, 9, ['Schubvonk', 'Donderrol'], 'Donderwals', '⚡', 'spiral', [
    [
      { type: 'damage', amount: 15 },
      { type: 'slow', amount: -1, turns: 1 },
      { type: 'gather', amount: 4 },
    ],
    [
      { type: 'damage', amount: 25 },
      { type: 'slow', amount: -1, turns: 1 },
      { type: 'gather', amount: 8 },
    ],
  ]),
  family(13, 2, 8, ['Rijpvlerk', 'Vorstgrendel'], 'Rijpslot', '❅', 'pinch', [
    [
      { type: 'damage', amount: 20 },
      { type: 'tax', amount: 3, targets: 1, turns: 2 },
    ],
    [
      { type: 'damage', amount: 25 },
      { type: 'tax', amount: 3, targets: 2, turns: 3 },
    ],
  ]),
  family(14, 4, 9, ['Gifblik', 'Vloekslang'], 'Gifgelofte', '☠', 'orbit', [
    [
      { type: 'damage', amount: 10 },
      { type: 'curse', amount: 10, turns: 2 },
    ],
    [
      { type: 'damage', amount: 20 },
      { type: 'curse', amount: 15, turns: 2 },
    ],
  ]),
  family(15, 3, 7, ['Echopels', 'Stormlynx'], 'Dondergalm', '◎', 'wave', [
    [
      { type: 'damage', amount: 15 },
      { type: 'echo', chance: 0.5, threshold: 30 },
    ],
    [
      { type: 'damage', amount: 20 },
      { type: 'echo', chance: 0.5, threshold: 30 },
    ],
  ]),
  family(16, 0, 4, ['Smeulworm', 'Asdraak'], 'Nasmeulen', '♨', 'spiral', [
    [
      { type: 'damage', amount: 5 },
      { type: 'burn', amount: 3, turns: 2 },
    ],
    [
      { type: 'damage', amount: 15 },
      { type: 'burn', amount: 4, turns: 2 },
    ],
  ]),
  family(17, 0, 6, ['Brandklauw', 'Kerfdraak'], 'Vuurkerven', '✘', 'pinch', [
    [
      { type: 'damage', amount: 6 },
      { type: 'brand', amount: 3 },
    ],
    [
      { type: 'damage', amount: 12 },
      { type: 'brand', amount: 5 },
    ],
  ]),
  family(18, 0, 6, ['Dwarrelvlam', 'Vlamwervel'], 'Vuurhoos', '↻', 'spiral', [
    [
      { type: 'damage', amount: 10 },
      { type: 'removeTiles', width: 1, height: 5 },
      { type: 'shuffleElement', element: 0 },
    ],
    [
      { type: 'damage', amount: 20 },
      { type: 'removeTiles', width: 2, height: 5 },
      { type: 'shuffleElement', element: 0 },
    ],
  ]),
  family(19, 0, 6, ['Sintelslurper', 'Vuurvreter'], 'Gloeiteug', '◉', 'siphon', [
    [
      { type: 'damage', amount: 10 },
      { type: 'absorb', amount: 2 },
    ],
    [
      { type: 'damage', amount: 15 },
      { type: 'absorb', amount: 3 },
    ],
  ]),
  family(20, 0, 7, ['Koolbek', 'Gulvlam'], 'Koolhonger', '◆', 'pinch', [
    [
      { type: 'damage', amount: 10 },
      { type: 'gather', amount: 3 },
    ],
    [
      { type: 'damage', amount: 20 },
      { type: 'gather', amount: 5 },
      { type: 'berries', amount: 1 },
    ],
  ]),
  family(21, 0, 7, ['Asmantel', 'Vuurfort'], 'Asbast', '⬡', 'guard', [
    [
      { type: 'damage', amount: 4 },
      { type: 'burn', amount: 4, turns: 2 },
      { type: 'shield', amount: 6 },
    ],
    [
      { type: 'damage', amount: 7 },
      { type: 'burn', amount: 4, turns: 3 },
      { type: 'shield', amount: 10 },
    ],
  ]),
  family(22, 0, 8, ['Maangloed', 'Bloedvleugel'], 'Bloedmaan', '☾', 'orbit', [
    [
      { type: 'damage', amount: 15 },
      { type: 'heal', amount: 5 },
      { type: 'moon', amount: 5 },
    ],
    [
      { type: 'damage', amount: 20 },
      { type: 'heal', amount: 10 },
      { type: 'moon', amount: 8 },
    ],
  ]),
  family(23, 0, 9, ['Lavahoorn', 'Magmabeuker'], 'Lavastormram', '▲', 'leap', [
    [
      { type: 'damage', amount: 20 },
      { type: 'sweep', amount: 1 },
    ],
    [
      { type: 'damage', amount: 30 },
      { type: 'sweep', amount: 2 },
    ],
  ]),
  family(24, 2, 4, ['Spatvis', 'Golfgulper'], 'Schuimhap', '◍', 'siphon', [
    [
      { type: 'damage', amount: 5 },
      { type: 'tide', amount: 3 },
    ],
    [
      { type: 'damage', amount: 15 },
      { type: 'tide', amount: 35 },
    ],
  ]),
  family(25, 2, 5, ['Drupstaart', 'Vloedbeest'], 'Wassend tij', '≋', 'wave', [
    [
      { type: 'damage', amount: 6 },
      { type: 'growth', amount: 3 },
    ],
    [
      { type: 'damage', amount: 12 },
      { type: 'growth', amount: 5 },
    ],
  ]),
  family(26, 2, 5, ['Sneeuwsnuit', 'Sneeuwslagtand'], 'Sneeuwstoot', '❄', 'fork', [
    [
      { type: 'damage', amount: 10 },
      { type: 'frost', amount: 3 },
    ],
    [
      { type: 'damage', amount: 15 },
      { type: 'frost', amount: 5 },
    ],
  ]),
  family(27, 2, 6, ['Spiegelvin', 'Dubbelvloed'], 'Spiegelgolf', '◇', 'fork', [
    [
      { type: 'damage', amount: 5 },
      { type: 'partner', amount: 1 },
      { type: 'follow', amount: 4, turns: 2 },
    ],
    [
      { type: 'damage', amount: 15 },
      { type: 'partner', amount: 2 },
      { type: 'follow', amount: 7, turns: 2 },
      { type: 'slow', amount: -1, turns: 1 },
    ],
  ]),
  family(28, 2, 7, ['Woelbek', 'Razegolf'], 'Razende vloed', '≫', 'leap', [
    [
      { type: 'damage', amount: 15 },
      { type: 'slow', amount: -1, turns: 1 },
      { type: 'rage', amount: 5 },
    ],
    [
      { type: 'damage', amount: 20 },
      { type: 'slow', amount: -1, turns: 2 },
      { type: 'rage', amount: 8 },
    ],
  ]),
  family(29, 2, 8, ['Spuitvin', 'Vloedspuit'], 'Fonteinschot', '💧', 'column', [
    [
      { type: 'damage', amount: 20 },
      { type: 'convertTiles', amount: 2, element: 2 },
    ],
    [
      { type: 'damage', amount: 25 },
      { type: 'convertTiles', amount: 4, element: 2 },
    ],
  ]),
  family(30, 2, 8, ['Mistvel', 'Wisselgolf'], 'Mistwisseling', '◐', 'orbit', [
    [
      { type: 'damage', amount: 10 },
      { type: 'shift', amount: 5 },
    ],
    [
      { type: 'damage', amount: 15 },
      { type: 'shift', amount: 8 },
    ],
  ]),
  family(31, 2, 8, ['Zuigkolk', 'Kolkgrijper'], 'Kolkval', '◎', 'spiral', [
    [
      { type: 'damage', amount: 10 },
      { type: 'trap', amount: 3, turns: 1 },
    ],
    [
      { type: 'damage', amount: 15 },
      { type: 'trap', amount: 3, turns: 2 },
    ],
  ]),
  family(32, 2, 9, ['Stroomslurf', 'Getijslurper'], 'Getijdrank', '≈', 'siphon', [
    [
      { type: 'damage', amount: 15 },
      { type: 'flow', amount: 1, turns: 2 },
    ],
    [
      { type: 'damage', amount: 20 },
      { type: 'flow', amount: 2, turns: 2 },
    ],
  ]),
  family(33, 1, 4, ['Doornpit', 'Stekelregen'], 'Doornsalvo', '➶', 'fork', [
    [
      { type: 'damage', amount: 4 },
      { type: 'ammo', amount: 2 },
    ],
    [
      { type: 'damage', amount: 7 },
      { type: 'ammo', amount: 3 },
    ],
  ]),
  family(34, 1, 4, ['Bessenspruit', 'Vruchtdrager'], 'Bessenregen', '✿', 'column', [
    [
      { type: 'damage', amount: 10 },
      { type: 'convertBerry', amount: 3 },
    ],
    [
      { type: 'damage', amount: 15 },
      { type: 'convertBerry', amount: 4 },
    ],
  ]),
  family(35, 1, 4, ['Kruidenknop', 'Heelbloesem'], 'Kruidenkus', '✚', 'bloom', [
    [
      { type: 'damage', amount: 5 },
      { type: 'regen', amount: 3, turns: 2 },
    ],
    [
      { type: 'damage', amount: 15 },
      { type: 'regen', amount: 3, turns: 3 },
    ],
  ]),
  family(36, 1, 5, ['Klavertje', 'Gelukskroon'], 'Geluksoogst', '☘', 'orbit', [
    [
      { type: 'damage', amount: 10 },
      { type: 'heal', amount: 5 },
      { type: 'luck', amount: 1 },
    ],
    [
      { type: 'damage', amount: 15 },
      { type: 'heal', amount: 10 },
      { type: 'luck', amount: 2 },
    ],
  ]),
  family(37, 1, 6, ['Offerknop', 'Offerboom'], 'Worteloffer', '♥', 'siphon', [
    [
      { type: 'heal', amount: 10 },
      { type: 'offer', amount: 5 },
    ],
    [
      { type: 'heal', amount: 15 },
      { type: 'offer', amount: 7 },
    ],
  ]),
  family(38, 1, 6, ['Rooffrucht', 'Doornrover'], 'Doornheffing', '✧', 'pinch', [
    [
      { type: 'damage', amount: 5 },
      { type: 'rob', amount: 1 },
      { type: 'reflect', amount: 5 },
    ],
    [
      { type: 'damage', amount: 15 },
      { type: 'rob', amount: 2 },
      { type: 'reflect', amount: 8 },
    ],
  ]),
  family(39, 1, 8, ['Plukpol', 'Oogstreus'], 'Plukfeest', '❀', 'spiral', [
    [
      { type: 'damage', amount: 10 },
      { type: 'harvest', amount: 0 },
    ],
    [
      { type: 'damage', amount: 20 },
      { type: 'harvest', amount: 3 },
    ],
  ]),
  family(40, 3, 4, ['Vonkvraat', 'Dondervreter'], 'Vonkenmaal', 'ϟ', 'siphon', [
    [
      { type: 'damage', amount: 4 },
      { type: 'growth', amount: 2 },
      { type: 'gather', amount: 2 },
    ],
    [
      { type: 'damage', amount: 8 },
      { type: 'growth', amount: 3 },
      { type: 'gather', amount: 4 },
    ],
  ]),
  family(41, 3, 6, ['Vonkschild', 'Spiegelpantser'], 'Spiegelkoepel', '⬡', 'guard', [
    [{ type: 'reflect', amount: 8 }],
    [{ type: 'reflect', amount: 14 }],
  ]),
  family(42, 3, 6, ['Echovonk', 'Donderklank'], 'Echogolf', '♫', 'wave', [
    [
      { type: 'damage', amount: 6 },
      { type: 'resonance', amount: 4 },
    ],
    [
      { type: 'damage', amount: 10 },
      { type: 'resonance', amount: 6 },
    ],
  ]),
  family(43, 3, 6, ['Schakelstaart', 'Wisselvonk'], 'Wisselstroom', '⇄', 'fork', [
    [
      { type: 'damage', amount: 5 },
      { type: 'removeTiles', width: 2, height: 2 },
      { type: 'switchMode', amount: 1 },
    ],
    [
      { type: 'damage', amount: 10 },
      { type: 'removeTiles', width: 3, height: 2 },
      { type: 'switchMode', amount: 2 },
    ],
  ]),
  family(44, 3, 7, ['Knetterweb', 'Dondernet'], 'Spanningsnet', '▦', 'pinch', [
    [
      { type: 'damage', amount: 15 },
      { type: 'web', amount: 4, turns: 1 },
    ],
    [
      { type: 'damage', amount: 25 },
      { type: 'web', amount: 6, turns: 2 },
    ],
  ]),
  family(45, 3, 7, ['Schietvonk', 'Stormschim'], 'Schichtsprong', '➳', 'leap', [
    [
      { type: 'damage', amount: 10 },
      { type: 'dodge', amount: 1 },
      { type: 'tempo', amount: 1, turns: 1 },
    ],
    [
      { type: 'damage', amount: 15 },
      { type: 'dodge', amount: 2 },
      { type: 'tempo', amount: 1, turns: 1 },
    ],
  ]),
  family(46, 3, 8, ['Vonkkern', 'Stroomgolem'], 'Kernlading', '✹', 'orbit', [
    [
      { type: 'damage', amount: 20 },
      { type: 'partner', amount: 1 },
      { type: 'fury', amount: 4, turns: 2 },
    ],
    [
      { type: 'damage', amount: 25 },
      { type: 'partner', amount: 2 },
      { type: 'fury', amount: 4, turns: 3 },
    ],
  ]),
  family(47, 4, 4, ['Kleursluier', 'Prismaschouw'], 'Prismadans', '◈', 'spiral', [
    [
      { type: 'damage', amount: 5 },
      { type: 'prism', amount: 3 },
    ],
    [
      { type: 'damage', amount: 10 },
      { type: 'prism', amount: 5 },
    ],
  ]),
  family(48, 4, 4, ['Droompluis', 'Droomhoeder'], 'Droomdeken', '☁', 'bloom', [
    [
      { type: 'damage', amount: 5 },
      { type: 'dream', amount: 5 },
    ],
    [{ type: 'dream', amount: 25 }],
  ]),
  family(49, 4, 5, ['Dwaallicht', 'Waanmist'], 'Dwaalspoor', '✧', 'wave', [
    [
      { type: 'damage', amount: 5 },
      { type: 'confuse', amount: 1, turns: 1 },
    ],
    [
      { type: 'damage', amount: 10 },
      { type: 'confuse', amount: 1, turns: 2 },
    ],
  ]),
  family(50, 4, 6, ['Schimluis', 'Geestenvraat'], 'Schaduwteug', '◉', 'siphon', [
    [
      { type: 'damage', amount: 10 },
      { type: 'leak', amount: 1, turns: 2 },
    ],
    [
      { type: 'damage', amount: 15 },
      { type: 'leak', amount: 2, turns: 2 },
    ],
  ]),
  family(
    51,
    4,
    6,
    ['Kiemschim', 'Vlamgeest', 'Golfgeest', 'Woudgeest', 'Stormgeest'],
    'Geestontwaking',
    '✦',
    'orbit',
    [
      [{ type: 'damage', amount: 10 }],
      [
        { type: 'damage', amount: 25 },
        { type: 'sweep', amount: 2 },
      ],
      [
        { type: 'damage', amount: 20 },
        { type: 'convertTiles', element: 2, amount: 4 },
      ],
      [
        { type: 'damage', amount: 15 },
        { type: 'heal', amount: 20 },
      ],
      [
        { type: 'damage', amount: 15 },
        { type: 'removeTiles', width: 3, height: 3 },
      ],
    ],
    [null, { tile: 0, cost: 7 }, { tile: 2, cost: 6 }, { tile: 1, cost: 6 }, { tile: 3, cost: 5 }],
  ),
  family(52, 4, 6, ['Maanpit', 'Maankroon'], 'Maanbloei', '☽', 'bloom', [
    [
      { type: 'damage', amount: 6 },
      { type: 'charge', amount: 2 },
    ],
    [
      { type: 'damage', amount: 10 },
      { type: 'charge', amount: 3 },
    ],
  ]),
  family(53, 4, 6, ['Waanwolk', 'Manamasker'], 'Waanzegel', '◑', 'pinch', [
    [
      { type: 'damage', amount: 10 },
      { type: 'illusion', amount: 2 },
    ],
    [
      { type: 'damage', amount: 20 },
      { type: 'illusion', amount: 4 },
    ],
  ]),
  family(54, 4, 7, ['Vloekoog', 'Onheilsblik'], 'Onheilsblik', '◉', 'column', [
    [
      { type: 'damage', amount: 15 },
      { type: 'expose', amount: 4, turns: 1 },
    ],
    [
      { type: 'damage', amount: 20 },
      { type: 'expose', amount: 4, turns: 2 },
    ],
  ]),
  family(55, 4, 7, ['Slotgeest', 'Zielenkerker'], 'Zielenslot', '⚿', 'guard', [
    [
      { type: 'damage', amount: 10 },
      { type: 'seal', amount: 1 },
    ],
    [
      { type: 'damage', amount: 15 },
      { type: 'seal', amount: 2 },
    ],
  ]),
  family(56, 4, 8, ['Spookslijm', 'Nevelvraat'], 'Neveloogst', '●', 'spiral', [
    [
      { type: 'damage', amount: 20 },
      { type: 'slime', amount: 2 },
    ],
    [
      { type: 'damage', amount: 25 },
      { type: 'slime', amount: 4 },
    ],
  ]),
  family(57, 4, 9, ['Sterrenkiem', 'Sterrenbron'], 'Sterrenregen', '✵', 'column', [
    [
      { type: 'damage', amount: 20 },
      { type: 'fountain', amount: 1, turns: 2 },
    ],
    [
      { type: 'damage', amount: 25 },
      { type: 'fountain', amount: 2, turns: 2 },
    ],
  ]),
].sort((a, b) => a.id - b.id);
if (families.some((f, i) => f.id !== i || !f.element || f.skills.length !== f.names.length))
  throw Error('Ongeldige familie');
function form(m) {
  const f = families[m.id];
  return f.branches?.[m.branch] ?? f;
}
const arenas = [
  {
    name: 'Crystal Falls',
    start: { type: 'shuffleElement', element: 2 },
    info: 'Alle Water-tegels wisselen bij elke beurtstart van plek.',
  },
  {
    name: 'Emerald Grove',
    berryLimit: 3,
    info: 'Maximaal 3 berries. Evolueren en Berry Boost kosten 3 berries. Een boost geeft 3 mana.',
  },
  { name: 'Coral Coast', info: 'Geen speciaal effect.' },
  {
    name: 'Ember Cavern',
    match: { element: 0, effect: damage(5) },
    info: 'Elke Fire-match doet 5 extra schade.',
  },
  {
    name: 'Astral Ruins',
    start: { type: 'wild' },
    info: 'Elke beurt wordt een willekeurige tegel een prisma. Het past bij elk element, behalve berries.',
  },
  {
    name: 'Clockwork Citadel',
    freeSwap: true,
    info: 'Je eerste wissel zonder match per beurt kost geen zet.',
  },
  {
    name: 'Moonlit Marsh',
    marsh: true,
    info: 'Je eerste match per beurt van een element dat je team mist, geneest 3 HP.',
  },
  {
    name: 'Amber Wastes',
    amber: true,
    info: 'Beurt zonder aanval? Je monster met de minste mana krijgt 1 mana. Bij gelijkstand beslist het lot.',
  },
  {
    name: 'Frostbound Palace',
    frost: true,
    info: 'De eerste monsteraanval op jou doet 5 minder schade. Je bescherming keert bij elke eigen beurtstart terug.',
  },
  {
    name: 'Void Nexus',
    discount: 1,
    info: 'Alle aanvallen kosten 1 mana minder, ook na evolutie. Minimum 3 mana.',
  },
].map((arena) => ({ berryLimit: 4, ...arena }));
module.exports = { families, arenas, elements, form };
