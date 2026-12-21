const damage = (amount) => ({ type: 'damage', amount });
const removeTiles = (width, height) => ({ type: 'removeTiles', width, height });
const families = [
  [
    'Fire',
    8,
    ['Vonkstaart', 'Pyrovar'],
    [
      [damage(20), removeTiles(1, 5)],
      [damage(25), removeTiles(2, 5)],
    ],
  ],
  ['Earth', 6, ['Mosbol', 'Floragran'], [10, 15].map((amount) => [damage(amount), { type: 'heal', amount }])],
  [
    'Water',
    6,
    ['Rimpel', 'Getijra'],
    [10, 20].map((n) => [damage(n), { type: 'convertTiles', element: 2, amount: 3 }]),
  ],
  [
    'Electric',
    4,
    ['Flitskever', 'Voltaris'],
    [
      [damage(5), removeTiles(2, 2)],
      [damage(10), removeTiles(3, 2)],
    ],
  ],
  [
    'Psychic',
    6,
    ['Sterstof', 'Nebulune'],
    [2, 3].map((amount) => [damage(amount * 5), { type: 'drainMana', amount }]),
  ],
].map(([element, cost, names, skills]) => ({ element, cost, names, skills }));
const arenas = [
  {
    name: 'Crystal Falls',
    start: { type: 'shuffleElement', element: 2 },
    info: 'Alle Water-tegels wisselen bij elke beurtstart van plek.',
  },
  { name: 'Emerald Grove', evolve: 3, info: 'Evolueren kost 3 berries. Een boost kost nog steeds 4.' },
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
];
module.exports = { families, arenas };
