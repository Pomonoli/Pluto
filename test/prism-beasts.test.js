const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createGame,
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
}
function duel() {
  const g = createGame(people, { arena: 'Coral Coast' });
  for (const id of [0, 2, 4, 1]) act(g, 'pick', { id });
  return g;
}
function seeded(t) {
  let x = 12345;
  t.mock.method(Math, 'random', () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}
const pattern = () => Array.from({ length: 35 }, (_, i) => ((i % 7) + Math.floor(i / 7)) % 6);
test('arena, unieke snake draft, beurtcontrole en starthitpoints', () => {
  assert.equal(normalizeRoomOptions({ arena: '???' }).arena, 'Random');
  const g = createGame(people, { arena: 'Ember Cavern' });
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
  const i = g.board.findIndex((v, i) => i % 7 !== 6 && !swap(g.board, i, i + 1));
  for (const [a, b] of [
    [i, i + 1],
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
  assert.equal(g.revision, 5);
  assert.equal(matches(g.board).length, 0);
  assert.ok(moves(g.board).length);
});
test('zwaartekracht en bord zonder zetten', () => {
  const board = pattern();
  assert.equal(moves(board).length, 0);
  const next = playable(board);
  assert.ok(moves(next).length);
  assert.equal(matches(next).length, 0);
  const original = board.slice();
  refill(board, new Set([7, 21]));
  assert.equal(board[21], original[14]);
  assert.equal(board[14], original[0]);
});
test('twee kruisende runs geven twee zetten, zeven tegels en twee Ember-treffers', (t) => {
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
  assert.equal(first.moves, 4);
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
    const { a, b } = moves(g.board)[0];
    g.board = swap(g.board, a, b);
    resolve(g);
    const clears = g.events.filter((e) => e.type === 'clear');
    if (clears.length > 1 && clears[1].moves > clears[0].moves) {
      assert.equal(matches(g.board).length, 0);
      return;
    }
    g.players.forEach((p) => {
      p.hp = p.maxHp;
    });
  }
  assert.fail('Geen bonuscascade');
});
test('evolutie, afzonderlijke boostkosten, automatische aanval en healing', () => {
  const g = duel(),
    me = g.players[g.first],
    foe = g.players[1 - g.first];
  g.arena = 1;
  me.berries = 3;
  me.hp = 50;
  me.team[1].mana = 2;
  act(g, 'power', { id: 1 });
  assert.equal(me.berries, 0);
  assert.equal(g.moves, 1);
  assert.ok(me.team[1].evolved);
  me.berries = 3;
  assert.throws(() => act(g, 'power', { id: 1 }));
  me.berries = 4;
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
    const g = createGame(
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
