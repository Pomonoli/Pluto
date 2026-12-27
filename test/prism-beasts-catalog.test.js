const draftGame = require('./prism-beasts-fixture');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { families, form } = require('../games/prism-beasts/catalog');
const { resolve, finishMove } = require('../games/prism-beasts/engine');
const { handleAction, tick, results } = require('../games/prism-beasts/server');
function setup(n, id, stage = 0) {
  const g = draftGame(
    Array.from({ length: n }, (_, i) => ({ id: String(i), name: 'P' + i })),
    { arena: 'Coral Coast' },
  );
  g.turnIndex = 0;
  g.picks = n * 2;
  g.board = Array.from({ length: 35 }, (_, i) => ((i % 7) + Math.floor(i / 7)) % 6);
  const m = { id, mana: 0, evolved: stage > 0 };
  if (stage && families[id].branches) m.branch = stage;
  const team = [m, { id: form(m).tile === 1 ? 0 : 1, mana: 0, evolved: false }];
  g.players.forEach((p, i) => {
    p.team = i
      ? [
          { id: 2, mana: 3, evolved: false },
          { id: 4, mana: 4, evolved: false },
        ]
      : team;
    p.berries = 3;
    p.hp = 60;
  });
  return g;
}
test('58 unieke aanvallen en 119 transparante WebP-vormen', () => {
  assert.equal(new Set(families.map((f) => f.attack)).size, 58);
  assert.equal(families.flatMap((f) => f.names).length, 119);
  for (const f of families)
    for (const i of f.names.keys()) {
      const data = fs.readFileSync(require.resolve('../games/prism-beasts/assets/m' + f.id + i + '.webp'));
      assert.equal(data.toString('ascii', 8, 12), 'WEBP');
      assert.ok(data.includes(Buffer.from('ALPH')) || data.includes(Buffer.from('VP8L')));
    }
});
for (const n of [2, 3, 4]) {
  test(n + ' spelers, elke vorm verdeelt schade en statussen over de actieve buren', (t) => {
    let seed = 728;
    t.mock.method(Math, 'random', () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    for (const f of families)
      for (const stage of f.names.keys()) {
        const g = setup(n, f.id, stage),
          m = g.players[0].team[0];
        m.mana = form(m).cost;
        resolve(g);
        assert.equal(g.events[0].stage, stage);
        assert.equal(g.events[0].targetIndex, 1);
        assert.ok(g.events.some((e) => e.type === 'hit' && e.id === f.id));
        assert.equal(g.events[0].statusIndex, n - 1);
        assert.ok(g.players.slice(2).every((p) => p.hp === 60));
        for (const p of g.players.slice(1, -1)) {
          assert.deepEqual(p.effects, []);
          assert.deepEqual(p.team.map((x) => x.mana), [3, 4]);
          assert.equal(p.berries, 3);
        }
        assert.ok(
          g.players.every(
            (p) => p.hp >= 0 && p.hp <= p.maxHp && p.team.every((x) => Number.isFinite(x.mana)),
          ),
        );
        g.moves = 0;
        finishMove(g);
      }
  });
  test(n + ' NPC’s spelen tot er één winnaar is', (t) => {
    let seed = 188 + n;
    t.mock.method(Math, 'random', () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    const g = draftGame(
      Array.from({ length: n }, (_, i) => ({ id: String(i), name: 'P' + i, isNpc: true })),
    );
    for (let i = 0; i < 800 && !g.gameOver; i++) tick(g, g.nextNpcAt + 1);
    assert.ok(g.gameOver);
    assert.deepEqual(
      results(g)
        .map((r) => r.placement)
        .sort(),
      Array.from({ length: n }, (_, i) => i + 1),
    );
  });
}
test('Kiemschim valideert de gekozen tak vóór betaling en gebruikt het juiste element', () => {
  for (const branch of [1, 2, 3, 4]) {
    const g = setup(2, 51);
    const p = g.players[0];
    p.berries = 4;
    const m = p.team[0];
    p.team[1].id = branch === 3 ? 0 : 1;
    const power = (branch) => handleAction(g, p.id, 'power', { id: 51, branch });
    for (const invalid of [0, 5, '2', undefined, branch === 3 ? 1 : 3]) assert.throws(() => power(invalid));
    assert.equal(p.berries, 4);
    power(branch);
    assert.equal(m.branch, branch);
    assert.deepEqual(form(m), { tile: [null, 0, 2, 1, 3][branch], cost: [null, 7, 6, 6, 5][branch] });
  }
});
test('reflectie wordt vóór de HP-grens berekend en schakelt nooit twee spelers tegelijk uit', () => {
  const g = setup(3, 9, true),
    [me, foe] = g.players;
  me.hp = 4;
  foe.hp = 2;
  foe.effects.push({ type: 'reflect', amount: 8, turns: 2 });
  me.team[0].mana = 9;
  resolve(g);
  assert.equal(me.placement, 3);
  assert.equal(foe.hp, 1);
});
test('web weigert een wissel zonder zetverlies en verdwijnt na de juiste beurt', () => {
  const g = setup(3, 44);
  g.players[0].team[0].mana = 7;
  resolve(g);
  g.moves = 0;
  finishMove(g);
  assert.equal(g.players[1].effects.length, 0);
  g.moves = 0;
  finishMove(g);
  const p = g.players[2],
    a = p.effects.find((e) => e.type === 'web').cells[0];
  assert.throws(() => handleAction(g, p.id, 'swap', { a, b: a % 7 === 6 ? a - 1 : a + 1 }), /vast/);
  assert.equal(g.moves, 2);
  g.moves = 0;
  finishMove(g);
  assert.ok(!p.effects.some((e) => e.type === 'web'));
});
test('brandschade elimineert het doel aan het einde van diens beurt', () => {
  const g = setup(4, 16);
  g.players[1].hp = 8;
  g.players[3].hp = 3;
  g.players[0].team[0].mana = 4;
  resolve(g);
  g.moves = 0;
  finishMove(g);
  assert.equal(g.players[1].hp, 3);
  for (let turn = 1; turn <= 3; turn++) {
    assert.equal(g.turnIndex, turn);
    g.moves = 0;
    finishMove(g);
  }
  assert.equal(g.players[3].placement, 4);
  assert.equal(g.turnIndex, 0);
});
test('aanvalsanimatie houdt de volledige zettijd beschikbaar tot afspeelbevestiging', (t) => {
  let now = 1000;
  t.mock.method(Date, 'now', () => now);
  const g = setup(2, 27, 1);
  g.moveSeconds = 10;
  const p = g.players[0];
  p.berries = 4;
  p.team[0].mana = 2;
  handleAction(g, p.id, 'power', { id: 27 });
  assert.ok(g.events.some((e) => e.type === 'attack'));
  now += 1400;
  assert.equal(tick(g, now), false);
  handleAction(g, p.id, 'ready', { revision: g.revision });
  assert.equal(g.deadline - now, 10000);
});
test('uitschakeling verwijdert manatoeslag zonder overvolle balk bij toeschouwers', () => {
  const g = setup(3, 0);
  const foe = g.players[1];
  foe.effects.push({ type: 'tax', amount: 3, turns: 2, target: 2 });
  foe.team[0].mana = 8;
  foe.hp = 1;
  g.players[0].team[0].mana = 8;
  resolve(g);
  assert.equal(foe.placement, 3);
  assert.equal(foe.team[0].mana, 6);
});

for (const [id, type] of [
  [6, 'block'], [9, 'slow'], [12, 'slow'], [13, 'tax'], [14, 'curse'], [21, 'burn'],
  [31, 'trap'], [44, 'web'], [49, 'confuse'], [50, 'leak'], [54, 'expose'], [55, 'block'],
]) {
  test(families[id].attack + ' raakt de vorige speler met ' + type + ' en de volgende met schade', () => {
    const g = setup(4, id);
    const [me, next, other, previous] = g.players;
    previous.hp = 0;
    previous.placement = 4;
    me.team[0].mana = form(me.team[0]).cost;
    resolve(g);
    const [cast] = g.events;
    assert.equal(cast.hasDamage, true);
    assert.equal(cast.hasDebuff, true);
    assert.equal(cast.statusIndex, 2);
    assert.ok(next.hp < 60);
    assert.equal(other.hp, 60);
    assert.ok(other.effects.some((e) => e.type === type));
    assert.deepEqual(previous.effects, []);
    if (id === 21) assert.ok(me.effects.some((e) => e.type === 'shield'));
  });
}
test('tweede aanval na uitschakeling slaat beide uitgeschakelde buren over', () => {
  const g = setup(4, 4);
  const [me, next, survivor, previous] = g.players;
  previous.hp = 0;
  previous.placement = 4;
  next.hp = 1;
  me.team[1].id = 13;
  for (const m of me.team) m.mana = form(m).cost;
  resolve(g);
  const casts = g.events.filter((e) => e.type === 'attack');
  assert.deepEqual(casts.map((e) => [e.targetIndex, e.statusIndex]), [[1, 2], [2, 2]]);
  assert.equal(survivor.team.reduce((sum, m) => sum + m.mana, 0), 5);
  assert.ok(survivor.effects.some((e) => e.type === 'tax'));
  assert.ok(survivor.hp < 60);
});
