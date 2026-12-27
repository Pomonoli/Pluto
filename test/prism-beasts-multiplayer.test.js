const draftGame = require('./prism-beasts-fixture');
const test = require('node:test');
const assert = require('node:assert/strict');
const { handleAction, serialize, results, tick } = require('../games/prism-beasts/server');
const { arenas } = require('../games/prism-beasts/catalog');

function roster(n) {
  return Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'Speler ' + i }));
}
function act(g, action, data = {}) {
  handleAction(g, g.players[g.turnIndex].id, action, { revision: g.revision, ...data });
}
function match(n, moveSeconds = 0) {
  const g = draftGame(roster(n), { arena: 'Coral Coast', moveSeconds, playerCount: n });
  const order = Array.from({ length: n }, (_, i) => (g.first + i) % n);
  for (const index of [...order, ...order.slice().reverse()]) {
    assert.equal(g.turnIndex, index);
    assert.equal(g.deadline, null);
    act(g, 'pick', { id: serialize(g).available[0] });
  }
  assert.equal(g.turnIndex, g.first);
  assert.ok(g.players.every((p) => p.team.length === 2));
  assert.equal(new Set(g.players.flatMap((p) => p.team.map((m) => m.id))).size, 2 * n);
  assert.equal(g.turnPhase, 'intro');
  act(g, 'ready');
  return g;
}
function seed(t) {
  let x = 1729;
  t.mock.method(Math, 'random', () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

for (const n of [2, 3, 4]) {
  test(n + ' spelers: bonuszet behoudt doelwit, timer draait de hele tafel rond', (t) => {
    seed(t);
    const g = match(n, 10);
    g.board = Array.from('50454342311415330520545334205125201', Number);
    act(g, 'swap', { a: 14, b: 21 });
    act(g, 'ready');
    act(g, 'swap', { a: 15, b: 22 });
    assert.equal(g.events[1].bonusMoves, 1);
    assert.ok(g.moves > 0);
    for (let i = 0; i < n; i++) {
      const current = (g.first + i) % n;
      const next = (current + 1) % n;
      assert.equal(g.turnIndex, current);
      for (let left = g.moves; left > 0; left--) {
        assert.equal(serialize(g).targetIndex, next);
        assert.equal(serialize(g).statusIndex, (current + n - 1) % n);
        if (g.awaitingPlayback) act(g, 'ready');
        assert.equal(tick(g, g.deadline - 1), false);
        assert.equal(tick(g, g.deadline), true);
      }
      assert.equal(g.turnIndex, next);
      assert.equal(g.turnPhase, 'intro');
      act(g, 'ready');
    }
  });
}

for (const n of [3, 4]) {
  test(n + ' spelers: fatale diefstal, toeschouwer, doorschuiven en eindplaatsen', () => {
    const g = match(n);
    const actor = g.players[g.first];
    actor.team[0] = { id: 7, evolved: true, mana: 3 };
    for (let i = 1; i < n; i++) {
      const target = (g.first + i) % n;
      const victim = g.players[target];
      victim.hp = 5;
      const donor = g.players[(g.first + n - 1) % n];
      donor.berries = 2;
      if (victim !== donor) victim.berries = 1;
      actor.berries = 4;
      actor.team[0].mana = 3;
      act(g, 'power', { id: 7 });
      assert.equal(victim.hp, 0);
      assert.equal(actor.berries, 2);
      assert.equal(donor.berries, 0);
      if (victim !== donor) assert.equal(victim.berries, 1);
      assert.equal(g.events.find((e) => e.type === 'hit').targetIndex, target);
      assert.equal(victim.placement, n - i + 1);
      const view = serialize(g, victim.id);
      assert.equal(view.canAct, false);
      assert.deepEqual(view.board, g.board);
      assert.throws(() => handleAction(g, victim.id, 'swap', { a: 0, b: 1 }));
      if (i === n - 1) break;
      const next = (target + 1) % n;
      assert.equal(view.targetIndex, next);
      assert.equal(g.turnIndex, g.first);
      // Spend the remaining move, then let each survivor play a full turn.
      for (let j = 0; j < 1 + 2 * (n - i - 1); j++) {
        const p = g.players[g.turnIndex];
        assert.ok(p.hp);
        p.berries = 4;
        const m = p.team[1];
        m.evolved = false;
        act(g, 'power', m);
        if (g.turnPhase) act(g, 'ready');
        if (!j) assert.equal(g.turnIndex, next);
      }
      assert.equal(g.turnIndex, g.first);
    }
    assert.equal(g.winnerId, actor.id);
    assert.equal(serialize(g).targetIndex, null);
    assert.deepEqual(results(g).map((r) => r.placement).sort(), Array.from({ length: n }, (_, i) => i + 1));
  });

  test(n + ' spelers: dodelijke vloek beëindigt ook een beurt met resterende zetten', () => {
    const g = match(n, 15);
    const p = g.players[g.first];
    p.hp = 5;
    p.effects.push({ type: 'curse', amount: 10, turns: 2 }, { type: 'regen', amount: 10, turns: 1 });
    p.berries = 4;
    p.team[0] = { id: 8, mana: 2, evolved: true };
    act(g, 'power', p.team[0]);
    assert.equal(p.hp, 0);
    assert.equal(g.turnIndex, (g.first + 1) % n);
    assert.equal(g.turnPhase, 'intro');
    assert.equal(g.deadline, null);
    act(g, 'ready');
    assert.equal(g.moves, 2);
    assert.ok(g.deadline);
  });

  test(n + ' NPC’s spelen alle arena’s uit met één winnaar', (t) => {
    seed(t);
    for (const { name } of arenas) {
      const g = draftGame(roster(n).map((p) => ({ ...p, isNpc: true })), { arena: name });
      for (let i = 0; !g.gameOver && i < 1200; i++) {
        assert.ok(g.players[g.turnIndex].hp);
        assert.ok(tick(g, Infinity));
      }
      assert.equal(g.players.filter((p) => p.hp).length, 1, name);
      assert.equal(results(g).filter((r) => r.won).length, 1);
      assert.equal(tick(g, Infinity), false);
    }
  });
}
