const draftGame = require('./prism-beasts-fixture');
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  handleAction,
  serialize,
  tick,
  results,
  normalizeRoomOptions,
} = require('../games/prism-beasts/server');
const { moves, matches, playable, swap, refill } = require('../games/prism-beasts/board');
const { resolve, effect, startTurn } = require('../games/prism-beasts/engine');
const { arenas, families } = require('../games/prism-beasts/catalog');
const people = [
  { name: 'Ada', id: 'a' },
  { name: 'Bo', id: 'b' },
];
function act(g, action, data) {
  handleAction(g, g.players[g.turnIndex].id, action, data);
  if (g.turnPhase) handleAction(g, g.players[g.turnIndex].id, 'ready', { revision: g.revision });
}
function duel() {
  const g = draftGame(people, { arena: 'Coral Coast' });
  for (const id of [0, 2, 4, 1]) act(g, 'pick', { id });
  return g;
}
function seeded(t) {
  let x = 12345;
  t.mock.method(Math, 'random', () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}
const pattern = () => Array.from({ length: 35 }, (_, i) => ((i % 7) + Math.floor(i / 7)) % 6);
test('arena, unieke snake draft, beurtcontrole en starthitpoints', () => {
  assert.equal(normalizeRoomOptions({ arena: '???' }).arena, undefined);
  const g = draftGame(people, { arena: 'Ember Cavern' });
  const a = g.first,
    b = 1 - a;
  assert.equal(serialize(g, people[a].id).location.name, 'Ember Cavern');
  assert.throws(() => handleAction(g, people[b].id, 'pick', { id: 1 }));
  act(g, 'pick', { id: 1 });
  assert.equal(g.turnIndex, b);
  assert.throws(() => act(g, 'pick', { id: 1 }));
  act(g, 'pick', { id: 0 });
  assert.equal(g.turnIndex, b);
  act(g, 'pick', { id: 3 });
  assert.equal(g.turnIndex, a);
  act(g, 'pick', { id: 4 });
  assert.deepEqual(
    g.players[a].team.map((m) => m.id),
    [1, 4],
  );
  assert.equal(g.players[a].hp, 80);
  assert.equal(g.players[b].hp, 85);
  assert.equal(g.turnIndex, a);
  assert.equal(g.moves, 2);
});
test('ongeldige zetten veranderen niets, ook bij rijgrens of vervalste input', () => {
  const g = duel(),
    copy = structuredClone(g);
  assert.throws(() => handleAction(g, people[1 - g.first].id, 'swap', { a: 0, b: 1 }));
  for (const [a, b] of [
    [0, 0],
    [2, 4],
    [1.5, 2.5],
    [6, 7],
    [0, 8],
    [-1, 0],
    ['0', 1],
    [0, 35],
  ])
    assert.throws(() => act(g, 'swap', { a, b }));
  assert.deepEqual(g, copy);
  const move = moves(g.board)[0];
  act(g, 'swap', move);
  assert.equal(g.revision, copy.revision + 1);
  assert.equal(matches(g.board).length, 0);
  assert.ok(moves(g.board).length);
});
test('alle 58 aangrenzende paren zijn legaal, zonder automatische herschikking', () => {
  const g = duel();
  g.board = pattern();
  const options = moves(g.board);
  assert.equal(options.length, 58);
  assert.ok(options.every((move) => !move.runs.length));
  const before = g.board.slice();
  resolve(g);
  assert.deepEqual(g.board, before);
  act(g, 'swap', { a: 0, b: 1 });
  assert.deepEqual(g.board, swap(before, 0, 1));
  assert.equal(g.moves, 1);
  assert.equal(g.turnIndex, g.first);
  assert.deepEqual(
    g.events.map((e) => e.type),
    ['swap'],
  );
  const next = swap(g.board, 6, 13);
  act(g, 'swap', { a: 6, b: 13 });
  assert.deepEqual(g.board, next);
  assert.equal(g.turnIndex, 1 - g.first);
  assert.equal(g.moves, 2);
});
test('ook twee gelijke tegels wisselen kost een zet', () => {
  const g = duel();
  g.board = pattern();
  g.board[0] = g.board[1];
  const before = g.board.slice();
  act(g, 'swap', { a: 0, b: 1 });
  assert.deepEqual(g.board, before);
  assert.equal(g.moves, 1);
});
test('NPC speelt door op een bord zonder directe matches', () => {
  const g = duel();
  g.board = pattern();
  g.players[g.first].isNpc = true;
  assert.ok(tick(g, Infinity));
  assert.equal(g.moves, 1);
  assert.equal(g.events[0].type, 'swap');
  assert.deepEqual(g.board, swap(pattern(), g.events[0].a, g.events[0].b));
});
test('zwaartekracht na het verwijderen van tegels', () => {
  const board = pattern();
  const original = board.slice();
  refill(board, new Set([7, 21]));
  assert.equal(board[21], original[14]);
  assert.equal(board[14], original[0]);
});
test('twee kruisende lijnen van vier geven één bonuszet, zeven tegels en twee Ember-treffers', (t) => {
  seeded(t);
  const g = duel();
  g.arena = 3;
  g.board = pattern();
  for (const i of [1, 8, 15, 22, 7, 9, 10]) g.board[i] = 0;
  g.board[0] = 4;
  g.board[29] = 3;
  assert.deepEqual(
    matches(g.board).map((r) => r.cells.length),
    [4, 4],
  );
  resolve(g);
  const first = g.events[0];
  assert.equal(first.moves, 3);
  assert.equal(first.bonusMoves, 1);
  assert.equal(first.cells.length, 7);
  assert.equal(first.players[g.first].team[0].mana, 7);
  assert.equal(first.players[1 - g.first].hp, 75);
});
test('cascades lossen automatisch op en leveren ook bonuszetten op', (t) => {
  seeded(t);
  const g = duel();
  for (let n = 0; n < 150; n++) {
    g.events = [];
    g.board = playable();
    const move = moves(g.board).find((m) => m.runs.length);
    if (!move) continue;
    const { a, b } = move;
    g.board = swap(g.board, a, b);
    resolve(g);
    const clears = g.events.filter((e) => e.type === 'clear');
    if (clears.length > 1 && clears[1].moves > clears[0].moves) {
      assert.equal(clears[1].bonusMoves, clears[1].moves - clears[0].moves);
      assert.equal(matches(g.board).length, 0);
      return;
    }
    g.players.forEach((p) => {
      p.hp = p.maxHp;
    });
  }
  assert.fail('Geen bonuscascade');
});
test('evolutie, arenagebonden boostkosten, automatische aanval en healing', () => {
  const g = duel(),
    me = g.players[g.first],
    foe = g.players[1 - g.first];
  g.arena = 1;
  me.berries = 3;
  me.hp = 50;
  me.team[1].mana = 5;
  act(g, 'power', { id: 1 });
  assert.equal(me.berries, 0);
  assert.equal(g.moves, 1);
  assert.ok(me.team[1].evolved);
  me.berries = 2;
  assert.throws(() => act(g, 'power', { id: 1 }));
  me.berries = 3;
  act(g, 'power', { id: 1 });
  assert.equal(me.hp, 65);
  assert.equal(foe.hp, 70);
  assert.equal(me.team[1].mana, 0);
  assert.equal(g.turnIndex, 1 - g.first);
  assert.equal(g.moves, 2);
  g.arena = 2;
  foe.berries = 3;
  assert.throws(() => act(g, 'power', { id: 2 }));
  foe.berries = 4;
  act(g, 'power', { id: 2 });
  assert.equal(foe.berries, 0);
});
test('vormen verwijderen het juiste gebied, converteren Water of stelen mana', () => {
  for (const level of [0, 1])
    for (const id of [0, 2, 3, 4]) {
      const g = duel(),
        enemy = g.players[1 - g.first];
      enemy.team[0].mana = 5;
      const water = g.board.filter((x) => x === 2).length;
      const skill = families[id].skills[level];
      for (const e of skill) effect(g, e);
      assert.equal(enemy.hp, 85 - [[20, 25], [], [10, 20], [5, 10], [10, 15]][id][level]);
      if (id === 0 || id === 3)
        assert.equal(g.events[0].cells.length, id === 0 ? 5 * (level + 1) : 4 + 2 * level);
      if (id === 2) assert.equal(g.board.filter((x) => x === 2).length, water + 3);
      if (id === 4) assert.equal(enemy.team[0].mana, 3 - level);
    }
});
test('beurtstart aan beide kanten, Water verplaatst, Coral neutraal, Astral maakt prisma', (t) => {
  seeded(t);
  for (const arena of [0, 2, 4])
    for (const side of [0, 1]) {
      const g = duel();
      g.arena = arena;
      g.turnIndex = side;
      const before = g.board.slice();
      startTurn(g);
      const after = g.events[0]?.board ?? g.board;
      if (arena === 0) {
        assert.equal(after.filter((x) => x === 2).length, before.filter((x) => x === 2).length);
        assert.ok(before.every((x, i) => x !== 2 || after[i] !== 2));
      } else if (arena === 2) assert.deepEqual(before, after);
      else assert.equal(after.filter((x) => x === 6).length, 1);
    }
});
test('prisma matcht alle elementen, nooit berries', () => {
  for (let id = 0; id < 6; id++) {
    const runs = matches([id, 6, id, ...pattern().slice(3)]);
    assert.equal(
      runs.some((r) => r.cells.includes(0)),
      id !== 5,
    );
  }
});
test('NPC’s draften en spelen alle arena’s uit met één winnaar', (t) => {
  seeded(t);
  for (const { name } of arenas) {
    const g = draftGame(
      people.map((p) => ({ ...p, isNpc: true })),
      { arena: name },
    );
    for (let i = 0; i < 500 && !g.gameOver; i++) assert.ok(tick(g, Infinity));
    assert.ok(g.gameOver, name);
    assert.equal(results(g).filter((r) => r.won).length, 1);
    assert.equal(g.players.find((p) => p.id !== g.winnerId).hp, 0);
    assert.equal(tick(g, Infinity), false);
  }
});

test('Fire op 6/8 krijgt drie tegels en valt eenmaal aan zonder restmana', (t) => {
  const g = duel();
  g.board = pattern();
  g.board.fill(0, 0, 3);
  const fire = g.players[g.first].team[0];
  fire.mana = 6;
  // Restore the pattern after the match and after Fire clears column zero.
  const draws = [0, 1, 2, 0, 0, 4, 3, 2, 1, 0];
  t.mock.method(Math, 'random', () => draws.shift() / 6);
  resolve(g);
  assert.deepEqual(g.board, pattern());
  assert.equal(fire.mana, 0);
  assert.equal(g.players[1 - g.first].hp, 65);
  assert.deepEqual(
    g.events.map((e) => e.type),
    ['clear', 'attack', 'clear', 'hit'],
  );
  assert.equal(g.events[0].players[g.first].team[0].mana, 8);
  assert.ok(g.events.every((event) => !event.bonusMoves));
});
test('na de aanval vult een nieuwe cascade de lege balk opnieuw', (t) => {
  const g = duel();
  g.board = pattern();
  g.board.fill(1, 0, 3);
  const earth = g.players[g.first].team[1];
  earth.mana = 5;
  const draws = [1, 1, 1, 0, 1, 2];
  t.mock.method(Math, 'random', () => draws.shift() / 6);
  resolve(g);
  assert.deepEqual(
    g.events.map((e) => e.type),
    ['clear', 'attack', 'hit', 'clear'],
  );
  assert.equal(earth.mana, 3);
  assert.equal(g.players[1 - g.first].hp, 75);
});
test('een grote mana-toekenning activeert elke vorm hoogstens één keer', () => {
  for (const [id, family] of families.entries())
    for (const evolved of [false, true]) {
      const g = duel();
      const monster = { id, evolved, mana: family.cost - 1 };
      g.players[g.first].team = [monster];
      // A fatal first hit isolates the grant from later cascades.
      g.players[1 - g.first].hp = 1;
      effect(g, { type: 'grantMana', element: family.tile, amount: family.cost * 3 });
      assert.equal(monster.mana, family.cost);
      resolve(g);
      assert.equal(g.events.find((e) => e.type === 'attack').players[g.first].team[0].mana, 0);
      const skill = family.skills[Number(evolved)];
      if (!skill.some((e) => ['gather', 'tide', 'charge', 'absorb'].includes(e.type))) {
        const prismMana = skill.some((e) => e.type === 'prism') && g.board[17] === 2 ? 2 : 0;
        assert.equal(monster.mana, prismMana, family.attack);
      }
      assert.equal(g.events.filter((e) => e.type === 'attack').length, 1);
    }
});

test('een voorbereidende wissel maakt een match van vier met bonuszet mogelijk', (t) => {
  seeded(t);
  const g = duel();
  g.board = Array.from('50454342311415330520545334205125201', Number);
  assert.ok(moves(g.board).every((move) => move.runs.every((run) => run.cells.length < 4)));
  act(g, 'swap', { a: 14, b: 21 });
  assert.equal(g.moves, 1);
  assert.equal(g.events.length, 1);
  act(g, 'swap', { a: 15, b: 22 });
  assert.deepEqual(g.events[1].cells, [21, 22, 23, 24]);
  assert.equal(g.events[1].moves, 1);
  assert.equal(g.events[1].bonusMoves, 1);
  assert.equal(g.turnIndex, g.first);
});

for (const [shape, cells] of [
  ['T', [9, 10, 11, 17, 24]],
  ['L', [9, 10, 11, 16, 23]],
  ['kruis', [10, 16, 17, 18, 24]],
]) {
  test(shape + ' van twee drietallen geeft één bonusmelding en vijf mana', (t) => {
    seeded(t);
    const g = duel();
    g.moves = 0;
    g.board = pattern().map((x) => 1 + (x % 5));
    for (const cell of cells) g.board[cell] = 0;
    assert.deepEqual(
      matches(g.board).map((run) => run.cells.length),
      [3, 3],
    );
    resolve(g);
    const event = g.events[0];
    assert.equal(event.bonusMoves, 1);
    assert.equal(event.moves, 1);
    assert.deepEqual(new Set(event.cells), new Set(cells));
    assert.equal(event.energy.length, 5);
    assert.equal(event.players[g.first].team[0].mana, 5);
  });
}

test('een verbindende kolom voegt twee drietallen samen, een losse vierling telt apart', (t) => {
  seeded(t);
  const g = duel();
  g.board = pattern().map((x) => 1 + (x % 5));
  for (const cell of [0, 1, 2, 8, 14, 15, 16, 28, 29, 30, 31]) g.board[cell] = 0;
  resolve(g);
  assert.equal(g.events[0].cells.length, 11);
  assert.equal(g.events[0].bonusMoves, 2);
  assert.equal(g.events[0].moves, 4);
});

test('twee verschillende elementen die alleen een prisma delen vormen geen vormbonus', (t) => {
  seeded(t);
  const g = duel();
  g.board = pattern().map((x) => 2 + (x % 4));
  for (const i of [16, 18]) g.board[i] = 0;
  for (const i of [10, 24]) g.board[i] = 1;
  g.board[17] = 6;
  resolve(g);
  assert.equal(g.events[0].bonusMoves, 0);
  assert.equal(g.events[0].energy.length, 5);
});

test('een vierling in twee opeenvolgende cascades geeft twee afzonderlijke bonusmeldingen', (t) => {
  const g = duel();
  g.board = pattern();
  g.board.fill(3, 0, 4);
  // Refill the same four slots with a second match and then restore the pattern.
  const draws = [3, 3, 3, 3, 0, 1, 2, 3];
  t.mock.method(Math, 'random', () => draws.shift() / 6);
  resolve(g);
  assert.deepEqual(
    g.events.map((event) => event.bonusMoves),
    [1, 1],
  );
  assert.equal(g.moves, 4);
  assert.deepEqual(g.board, pattern());
});
