const draftGame = require('./prism-beasts-fixture');
const test = require('node:test');
const assert = require('node:assert/strict');
const { handleAction, serialize, tick } = require('../games/prism-beasts/server');
const { effect, resolve } = require('../games/prism-beasts/engine');
const { arenas } = require('../games/prism-beasts/catalog');

function draft(n, arena, moveSeconds = 0) {
  const players = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i }));
  const g = draftGame(players, { arena, moveSeconds });
  const act = (action, data = {}) =>
    handleAction(g, g.players[g.turnIndex].id, action, { revision: g.revision, ...data });
  while (g.picks < 2 * n) act('pick', { id: serialize(g).available[0] });
  const me = g.players[g.first];
  return { g, act, me, view: () => serialize(g, me.id) };
}

for (const n of [2, 3, 4]) {
  for (const arena of ['Crystal Falls', 'Astral Ruins']) {
    test(n + ' spelers in ' + arena + ': eerst intro, dan arena en cascades, dan pas invoer en klok', (t) => {
      let now = 100000;
      t.mock.method(Date, 'now', () => now);
      let seed = 42;
      t.mock.method(Math, 'random', () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
      const { g, act, me, view } = draft(n, arena, 15);
      const foe = g.players[(g.first + 1) % n];
      assert.equal(g.turnPhase, 'intro');
      assert.deepEqual(g.events, []);
      assert.equal(view().remainingMs, null);
      assert.equal(view().canAct, false);
      assert.throws(() => handleAction(g, foe.id, 'ready', { revision: g.revision }));
      assert.throws(() => act('swap', { a: 0, b: 1 }));
      // Force several runs that survive even a water shuffle.
      g.board.fill(5);
      g.board[0] = 2;
      const before = g.board.slice();
      now += 1250;
      assert.equal(tick(g, now), false);
      assert.deepEqual(g.board, before);
      const revision = g.revision;
      act('ready');
      assert.equal(g.turnPhase, 'effects');
      assert.equal(g.events[0].type, 'convert');
      assert.ok(g.events.some((e) => e.type === 'clear' && e.bonusMoves));
      assert.equal(view().remainingMs, null);
      assert.equal(view().canAct, false);
      assert.throws(() => act('ready', { revision }));
      assert.throws(() => act('power', { id: me.team[0].id }));
      now += 2000;
      act('ready');
      assert.equal(view().remainingMs, 15000);
      assert.equal(view().canAct, true);
      assert.equal(g.turnPhase, null);
      assert.throws(() => act('ready'));
      assert.ok(g.moves > 2);
      act('power', { id: me.team[0].id });
      assert.equal(g.turnPhase, null);
      assert.equal(g.turnIndex, g.first);
    });
  }
}

test('zonder timer wacht de beurtstart op de speler, met timer bestaat een uitweg bij verbindingsverlies', () => {
  const { g, act, view } = draft(3, 'Astral Ruins');
  assert.equal(tick(g, Date.now() + 60000), false);
  act('ready');
  assert.equal(view().canAct, false);
  act('ready');
  assert.equal(view().canAct, true);
  assert.equal(view().remainingMs, null);
  const timed = draft(4, 'Astral Ruins', 10).g;
  assert.equal(tick(timed, timed.phaseUntil), true);
  assert.equal(timed.turnPhase, 'effects');
  const end = timed.phaseUntil;
  assert.equal(tick(timed, end), true);
  assert.equal(timed.deadline, end + 10000);
});

for (const { name } of arenas) {
  test(name + ': voorraad, boost, diefstal, verzamelen en berryvaardigheid', (t) => {
    let seed = 77;
    t.mock.method(Math, 'random', () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    const { g, act, me, view } = draft(3, name);
    act('ready');
    if (g.turnPhase) act('ready');
    const limit = name === 'Emerald Grove' ? 3 : 4;
    assert.equal(view().location.berryLimit, limit);
    const m = me.team[0];
    m.id = 0;
    m.evolved = true;
    m.mana = 0;
    me.berries = limit - 1;
    assert.throws(() => act('power', m));
    effect(g, { type: 'berries', amount: 3 });
    assert.equal(me.berries, limit);
    act('power', m);
    assert.equal(me.berries, 0);
    assert.equal(m.mana, limit);
    const enemy = g.players[(g.first + 2) % 3];
    enemy.berries = 2;
    me.berries = limit - 1;
    effect(g, { type: 'steal', amount: 2 }, m);
    assert.equal(me.berries, limit);
    assert.equal(enemy.berries, 0);
    g.board.fill(5);
    me.berries = 0;
    effect(g, { type: 'gather', amount: 8 });
    assert.equal(me.berries, limit);
    me.berries = 0;
    g.board.fill(5);
    resolve(g);
    assert.equal(me.berries, limit);
  });
}
