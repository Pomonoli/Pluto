const damage = (amount) => ({ type: 'damage', amount });
const removeTiles = (width, height) => ({ type: 'removeTiles', width, height });
const elements = ['Fire', 'Earth', 'Water', 'Electric', 'Psychic'];
// Stable family IDs also identify each pair of sprites. The tile is independent.
function family(id, element, cost, names, skills) {
  return { id, element, tile: elements.indexOf(element), cost, names, skills };
}
const stages = (base, evolved, build) => [base, evolved].map((n, i) => [damage(n), ...build(i)]);
const families = [
  [
    0,
    'Fire',
    8,
    ['Vonkstaart', 'Pyrovar'],
    [
      [damage(20), removeTiles(1, 5)],
      [damage(25), removeTiles(2, 5)],
    ],
  ],
  [
    1,
    'Earth',
    6,
    ['Mosbol', 'Floragran'],
    [10, 15].map((amount) => [damage(amount), { type: 'heal', amount }]),
  ],
  [
    2,
    'Water',
    6,
    ['Rimpel', 'Getijra'],
    [10, 20].map((n) => [damage(n), { type: 'convertTiles', element: 2, amount: 3 }]),
  ],
  [
    3,
    'Electric',
    4,
    ['Flitskever', 'Voltaris'],
    [
      [damage(5), removeTiles(2, 2)],
      [damage(10), removeTiles(3, 2)],
    ],
  ],
  [
    4,
    'Psychic',
    6,
    ['Sterstof', 'Nebulune'],
    [2, 3].map((amount) => [damage(amount * 5), { type: 'drainMana', amount }]),
  ],
  [
    5,
    'Electric',
    7,
    ['Flitspoot', 'Sprongvolt'],
    stages(15, 20, (i) => [{ type: 'tempo', amount: 1, turns: 1 + i }]),
  ],
  [6, 'Fire', 4, ['Sinteltik', 'Schroeischaar'], stages(5, 15, () => [{ type: 'block', moves: 3 }])],
  [7, 'Psychic', 7, ['Schemermask', 'Nachtgrijp'], stages(10, 15, (i) => [{ type: 'steal', amount: 1 + i }])],
  [
    8,
    'Earth',
    6,
    ['Bramstekel', 'Bessenbast'],
    stages(10, 20, (i) => [{ type: 'berries', amount: 1 + 2 * i }]),
  ],
  [
    9,
    'Water',
    9,
    ['IJsvin', 'Kraakgolf'],
    stages(30, 40, (i) => [{ type: 'tempo', amount: -1, turns: 1 + i }]),
  ],
  [
    10,
    'Earth',
    6,
    ['Dauwkalf', 'Lentekroon'],
    stages(5, 10, (i) => [{ type: 'regen', amount: 5 + 5 * i, turns: 3 - i }]),
  ],
  [11, 'Fire', 7, ['Gloeivink', 'Zonneveer'], stages(10, 20, (i) => [{ type: 'partner', amount: 2 + i }])],
  [
    12,
    'Electric',
    9,
    ['Schubvonk', 'Donderrol'],
    stages(15, 25, (i) => [
      { type: 'slow', amount: -1, turns: 1 },
      { type: 'gather', amount: 4 + 4 * i },
    ]),
  ],
  [
    13,
    'Water',
    8,
    ['Rijpinkt', 'Vorstkraken'],
    stages(20, 25, (i) => [{ type: 'tax', amount: 3, targets: 1 + i, turns: 2 + i }]),
  ],
  [
    14,
    'Psychic',
    9,
    ['Gifblik', 'Vloekslang'],
    stages(10, 20, (i) => [{ type: 'curse', amount: 10 + 5 * i, turns: 2 }]),
  ],
  [
    15,
    'Electric',
    7,
    ['Echopels', 'Stormlynx'],
    stages(15, 20, () => [{ type: 'echo', chance: 0.5, threshold: 30 }]),
  ],
]
  .map((args) => family(...args))
  .sort((a, b) => a.id - b.id);
if (families.some((f, index) => f.id !== index || f.tile < 0)) throw Error('Ongeldige familie-ID of element');
const arenas = [
  {
    name: 'Crystal Falls',
    start: { type: 'shuffleElement', element: 2 },
    info: 'Alle Water-tegels wisselen bij elke beurtstart van plek.',
  },
  { name: 'Emerald Grove', berryLimit: 3, info: 'Maximaal 3 berries. Evolueren en Berry Boost kosten 3 berries. Een boost geeft 3 mana.' },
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
].map((arena) => ({ berryLimit: 4, ...arena }));
module.exports = { families, arenas, elements };
