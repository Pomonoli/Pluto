const test = require('node:test');
const assert = require('node:assert/strict');
const { createGame, handleAction, serialize, tick } = require('../games/prism-beasts/server');
const { arenas, families, form } = require('../games/prism-beasts/catalog');
const { startTurn, resolve, advance } = require('../games/prism-beasts/engine');
const { manaCost, grant } = require('../games/prism-beasts/effects');
const draftGame = require('./prism-beasts-fixture');
const roster = (n) => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i }));
function battle(n, arena) {
  const g = draftGame(roster(n), { arena });
  for (const p of g.players) p.team = [1, 0].map((id) => ({ id, mana: 0, evolved: false }));
  g.picks = 2 * n;
  g.turnIndex = 0;
  g.board = Array.from({ length: 35 }, (_, i) => ((i % 7) + Math.floor(i / 7)) % 6);
  startTurn(g);
  return g;
}

test('drie gelijke stemmen bezetten precies drie van de vier loten', (t) => {
  const g = createGame(roster(4));
  for (const p of g.players.slice(0, 3)) handleAction(g, p.id, 'vote', { arena: 0 });
  let draw;
  t.mock.method(Math, 'random', () => draw);
  for (const i of [0, 1, 2, 3]) {
    draw = (i + 0.5) / 4;
    const copy = structuredClone(g);
    handleAction(copy, 'p3', 'vote', { arena: 9 });
    assert.equal(copy.arena, i === 3 ? 9 : 0);
  }
});

for (const n of [2, 3, 4]) {
  test(n + ' spelers stemmen, hervatten en draften zonder dubbele keuzes', () => {
    const g = createGame(roster(n), { arena: 'Coral Coast' });
    assert.equal(serialize(g).arenas.length, 10);
    assert.throws(() => handleAction(g, g.players[g.first].id, 'pick', { id: 1 }));
    assert.throws(() => handleAction(g, 'p0', 'vote', { arena: 10 }));
    for (const p of g.players) {
      handleAction(g, p.id, 'vote', { arena: 5 });
      assert.throws(() => handleAction(g, p.id, 'vote', { arena: 1 }));
    }
    assert.equal(g.arena, 5);
    assert.equal(tick(g, g.revealUntil - 1), false);
    assert.equal(serialize(g).available.length, 0);
    tick(g, g.revealUntil);
    const colors = new Set();
    while (g.picks < 2 * n) {
      const p = g.players[g.turnIndex];
      const revision = g.revision;
      const available = serialize(g, p.id).available;
      if (p.team.length)
        assert.throws(() => handleAction(g, p.id, 'randomPick', { revision, tile: form(p.team[0]).tile }));
      const tile = g.picks === 0 ? 2 : -1;
      handleAction(g, p.id, 'randomPick', { revision, tile });
      const m = p.team.at(-1);
      assert.ok(available.includes(m.id));
      if (g.picks === 1) assert.equal(form(m).tile, 2);
      colors.add(form(m).tile);
      if (g.picks <= 5) assert.equal(colors.size, g.picks);
      assert.throws(() => handleAction(g, p.id, 'randomPick', { revision, tile: -1 }));
      for (const peer of g.players)
        assert.deepEqual(
          serialize(structuredClone(g), peer.id).players.map((q) => q.team),
          g.players.map((q) => q.team),
        );
    }
    assert.equal(g.turnPhase, 'intro');
  });
  test(n + ' spelers, automatische stemmen en privékeuze', () => {
    const g = createGame(roster(n));
    handleAction(g, 'p0', 'vote', { arena: 'random' });
    assert.ok(arenas[serialize(g, 'p0').myVote]);
    assert.equal(serialize(g, 'p1').myVote, null);
    assert.equal(serialize(g, 'p1').votes, undefined);
    assert.equal(tick(g, g.voteUntil - 1), false);
    assert.ok(tick(g, g.voteUntil));
    assert.ok(g.votes.every((i) => arenas[i]));
    assert.ok(g.votes.includes(g.arena));
  });
  test(n + ' spelers, Clockwork rekent alleen de tweede misser aan', () => {
    const g = battle(n, 'Clockwork Citadel');
    handleAction(g, 'p0', 'swap', { a: 0, b: 1 });
    assert.equal(g.moves, 2);
    handleAction(g, 'p0', 'swap', { a: 0, b: 1 });
    assert.equal(g.moves, 1);
    startTurn(g);
    assert.ok(g.freeSwap);
  });
  test(n + ' spelers, Marsh telt ontbrekende elementen één keer per beurt', (t) => {
    const g = battle(n, 'Moonlit Marsh'),
      p = g.players[0];
    p.hp = 50;
    let seed = 123;
    t.mock.method(Math, 'random', () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    g.board.fill(5, 0, 3);
    const board = g.board.slice();
    g.board.fill(3, 7, 11);
    g.board.fill(4, 14, 17);
    resolve(g);
    assert.equal(p.hp, 53);
    assert.ok(g.moves >= 3);
    g.board = board;
    g.board.fill(2, 7, 10);
    resolve(g);
    assert.equal(p.hp, 53);
  });
  test(n + ' spelers, Amber activeert volle mana en slaat aanvallers over', () => {
    const g = battle(n, 'Amber Wastes'),
      [a, b] = g.players;
    a.team[0].mana = 5;
    a.team[1].mana = 6;
    g.moves = 0;
    advance(g, startTurn);
    assert.equal(a.team[0].mana, 0);
    assert.equal(b.hp, b.maxHp - 10);
    grant(b, b.team[0], 100);
    resolve(g);
    g.moves = 0;
    advance(g, startTurn);
    assert.deepEqual(
      b.team.map((m) => m.mana),
      [0, 0],
    );
  });
  test(n + ' spelers, Frost beschermt ook vóór de eerste eigen beurt en vernieuwt', () => {
    const g = battle(n, 'Frostbound Palace'),
      [a, b] = g.players;
    function hit() {
      grant(a, a.team[0], 6);
      resolve(g);
    }
    hit();
    assert.equal(b.hp, b.maxHp - 5);
    hit();
    assert.equal(b.hp, b.maxHp - 15);
    g.turnIndex = 1;
    startTurn(g);
    g.turnIndex = 0;
    hit();
    assert.equal(b.hp, b.maxHp - 20);
  });
  test(n + ' spelers, Void begrenst mana voor elke evolutietak en respecteert belasting', () => {
    const g = battle(n, 'Void Nexus'),
      p = g.players[0];
    for (const f of families)
      for (const branch of f.branches?.keys() ?? [0, 1]) {
        const m = { id: f.id, branch, evolved: !!branch, mana: 0 };
        const cost = Math.max(3, form(m).cost - 1);
        assert.equal(grant(p, m, 100), cost);
        p.effects = [{ type: 'tax', target: m.id, amount: 2 }];
        assert.equal(manaCost(p, m), cost + 2);
        p.effects = [];
      }
  });
}
