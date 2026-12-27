const draftGame = require('./prism-beasts-fixture');
const test = require('node:test');
const assert = require('node:assert/strict');
const { handleAction, serialize, tick } = require('../games/prism-beasts/server');
const { families } = require('../games/prism-beasts/catalog');
const { resolve, finishMove, startTurn, effect } = require('../games/prism-beasts/engine');
const { manaCost, grant } = require('../games/prism-beasts/effects');
const people = [
  { id: 'a', name: 'Ada' },
  { id: 'b', name: 'Bo' },
];
const monster = (id, evolved = false, mana = 0) => ({ id, evolved, mana });
function duel(id, evolved) {
  const g = draftGame(people, { arena: 'Coral Coast' });
  g.turnIndex = 0;
  g.picks = 4;
  g.board = Array.from({ length: 35 }, (_, i) => ((i % 7) + Math.floor(i / 7)) % 6);
  const [me, foe] = g.players;
  me.team = [monster(id, evolved), monster(families[id].tile === 1 ? 0 : 1)];
  foe.team = [monster(2, false, 1), monster(4, false, 4)];
  foe.berries = 3;
  return { g, me, foe };
}
function end(g) {
  g.moves = 0;
  finishMove(g);
}
function seed(t, x = 12345) {
  t.mock.method(Math, 'random', () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}
test('draft laat dezelfde kleur bij de tegenstander toe, nooit dezelfde familie of eigen dubbele kleur', () => {
  const g = draftGame(people, { arena: 'Coral Coast' });
  const pick = (id) => handleAction(g, g.players[g.turnIndex].id, 'pick', { id });
  assert.equal(serialize(g, 'a').available.length, 58);
  pick(5);
  assert.throws(() => pick(5));
  pick(12);
  assert.throws(() => pick(3));
  pick(6);
  assert.throws(() => pick(15));
  pick(11);
  assert.equal(g.picks, 4);
});
for (const [id, tile, cost, base, up] of [
  [5, 3, 7, 15, 20],
  [6, 0, 4, 5, 15],
  [7, 4, 7, 10, 15],
  [8, 1, 6, 10, 20],
  [9, 2, 9, 30, 40],
  [10, 1, 6, 5, 10],
  [11, 0, 7, 10, 20],
  [12, 3, 9, 15, 25],
  [13, 2, 8, 20, 25],
  [14, 4, 9, 10, 20],
  [15, 3, 7, 15, 20],
]) {
  for (const level of [0, 1])
    test(families[id].names[level] + ' gebruikt de juiste tegels, manakost, schade en vaardigheid', (t) => {
      seed(t);
      const { g, me, foe } = duel(id, !!level);
      me.hp = 35;
      const hp = foe.hp;
      effect(g, { type: 'grantMana', element: tile, amount: cost - 1 });
      resolve(g);
      assert.equal(g.events.length, 0);
      effect(g, { type: 'grantMana', element: tile, amount: 1 });
      resolve(g);
      const hit = g.events.find((e) => e.type === 'hit');
      assert.equal(hit.players[1].hp, hp - (level ? up : base));
      assert.equal(g.events[0].players[0].team[0].mana, 0);
      switch (id) {
        case 5:
        case 9:
          assert.equal(g.moves, 2);
          for (let i = 0; i < 3; i++) {
            end(g);
            assert.equal(g.moves, 2);
            end(g);
            assert.equal(g.moves, i <= level ? (id === 5 ? 3 : 1) : 2);
          }
          break;
        case 6: {
          const target = foe.team.find((m) => m.id === foe.effects[0].target);
          end(g);
          g.moves = 4;
          for (let i = 3; i > 0; i--) {
            assert.equal(foe.effects[0].moves, i);
            assert.equal(grant(foe, target, 3), 0);
            handleAction(g, 'b', 'swap', { a: 0, b: 1 });
          }
          assert.equal(grant(foe, target, 1), 1);
          break;
        }
        case 7:
          assert.deepEqual(
            foe.team.map((m) => m.mana),
            [1, 3 - level],
          );
          assert.deepEqual([me.team[0].mana, me.berries, foe.berries], [1 + level, 1 + level, 2 - level]);
          break;
        case 8:
          assert.equal(me.berries, level ? 3 : 1);
          break;
        case 10:
          assert.equal(me.hp, 35);
          for (let i = 1; i <= 4; i++) {
            end(g);
            assert.equal(me.hp, 35 + Math.min(i, 3 - level) * (level ? 10 : 5));
            end(g);
          }
          break;
        case 11:
          assert.equal(me.team[1].mana, 2 + level);
          break;
        case 12: {
          const clear = g.events[1];
          assert.equal(new Set(clear.cells).size, level ? 8 : 4);
          assert.equal(clear.bonusMoves, 0);
          assert.equal(
            clear.players[0].berries,
            Math.min(4, clear.cells.filter((i) => g.events[0].board[i] === 5).length),
          );
          for (const m of clear.players[0].team)
            assert.equal(
              m.mana,
              clear.cells.filter((i) => g.events[0].board[i] === families[m.id].tile).length,
            );
          end(g);
          assert.equal(g.moves, 1);
          end(g);
          end(g);
          assert.equal(g.moves, 2);
          break;
        }
        case 13:
          end(g);
          for (let i = 0; i < 2 + level; i++) {
            assert.equal(foe.team.filter((m) => manaCost(foe, m) === 9).length, 1 + level);
            end(g);
            end(g);
          }
          assert.ok(foe.team.every((m) => manaCost(foe, m) === 6));
          break;
        case 14: {
          end(g);
          const start = foe.hp;
          for (let i = 1; i <= 3; i++) {
            foe.team[1].mana = 6;
            resolve(g);
            assert.equal(foe.hp, start - Math.min(i, 2) * (level ? 15 : 10));
            end(g);
            end(g);
          }
          break;
        }
        case 15:
          me.hp = 30;
          me.team[0].mana = 3;
          end(g);
          end(g);
          end(g);
          end(g);
          assert.equal(foe.hp, hp - 2 * (level ? up : base));
          assert.equal(me.team[0].mana, 3);
          assert.equal(g.events.filter((e) => e.free).length, 1);
      }
    });
}
test('herhaling boven 30 HP gebruikt de 50%-grens en plant niets opnieuw in', (t) => {
  const { g, me, foe } = duel(15, true);
  let roll = 0.5;
  t.mock.method(Math, 'random', () => roll);
  for (const n of [0.5, 0.499]) {
    roll = n;
    me.team[0].mana = 7;
    resolve(g);
    startTurn(g);
    assert.equal(me.effects.length, 0);
  }
  assert.equal(foe.hp, foe.maxHp - 60);
});
test('partner vult een bijna volle balk één keer, blokkade voorkomt overdracht en boost', () => {
  const { g, me } = duel(11, true);
  const other = me.team[1];
  other.mana = 5;
  other.evolved = true;
  me.berries = 4;
  me.effects.push({ type: 'block', moves: 1, target: other.id });
  assert.throws(() => handleAction(g, 'a', 'power', { id: other.id }));
  assert.equal(me.berries, 4);
  me.team[0].mana = 7;
  resolve(g);
  assert.equal(other.mana, 5);
  finishMove(g);
  me.team[0].mana = 7;
  resolve(g);
  assert.equal(other.mana, 0);
  assert.equal(g.events.filter((e) => e.type === 'attack' && e.id === other.id).length, 1);
});
test('reconnect behoudt manakost, blokkade en duur, vervallen toeslag activeert volle balk', () => {
  const { g, me, foe } = duel(13, true);
  me.team[0].mana = 8;
  resolve(g);
  foe.effects.push({ type: 'block', target: 2, moves: 3 });
  end(g);
  const copy = JSON.parse(JSON.stringify(g));
  const view = serialize(copy, 'b', new Map([['b', true]]));
  assert.deepEqual(view.players[1].effects, foe.effects);
  assert.equal(view.canAct, true);
  copy.players[1].team[1].mana = 8;
  for (let i = 0; i < 5; i++) end(copy);
  assert.equal(copy.players[1].team[1].mana, 0);
  assert.equal(copy.players[0].hp, me.maxHp - 10);
});
test('dubbele straf slaat een beurt over en verwerkt herstel zonder vastlopen', () => {
  const { g, me } = duel(9, true);
  me.hp = me.maxHp - 3;
  me.team[0].mana = 9;
  resolve(g);
  end(g);
  me.effects.push({ type: 'slow', turns: 1, amount: -1 }, { type: 'regen', turns: 1, amount: 10 });
  end(g);
  assert.equal(g.turnIndex, 1);
  assert.equal(g.moves, 2);
  assert.equal(me.hp, me.maxHp);
  end(g);
  assert.equal(g.moves, 1);
});
test('willekeurige verzameling laat een normale cascade met bonus en mana toe', (t) => {
  seed(t);
  const { g, me } = duel(12, true);
  g.board.fill(1);
  me.team[0].mana = 9;
  resolve(g);
  const clears = g.events.filter((e) => e.type === 'clear');
  assert.equal(clears[0].bonusMoves, 0);
  assert.ok(clears[1].bonusMoves > 0);
  assert.ok(g.events.some((e) => e.type === 'attack' && e.id === 1));
});
test('bots spelen met elke nieuwe familie tot het einde zonder negatieve waarden', (t) => {
  seed(t);
  for (let id = 5; id <= 15; id++) {
    const { g, me } = duel(id, true);
    for (const p of g.players) p.isNpc = true;
    me.team[0].mana = families[id].cost - 1;
    me.berries = 4;
    me.team[1].evolved = true;
    for (let i = 0; !g.gameOver && i < 500; i++) {
      assert.ok(tick(g, Infinity));
      assert.ok(g.moves >= 0);
      for (const p of g.players) {
        assert.ok(p.berries >= 0 && p.berries <= 4 && p.hp >= 0 && p.hp <= p.maxHp);
        assert.ok(p.team.every((m) => m.mana >= 0 && m.mana <= manaCost(p, m)));
      }
    }
    assert.ok(g.gameOver);
  }
});
test('een bonuscascade bij vervallen manatoeslag laat de overige looptijden intact', (t) => {
  const { g, me } = duel(0, true);
  seed(t, 89);
  me.team[0].mana = 8;
  me.effects = [
    { type: 'tax', target: 0, turns: 1, amount: 3 },
    { type: 'tax', target: 1, turns: 2, amount: 3 },
    { type: 'curse', amount: 10, turns: 2 },
    { type: 'regen', amount: 5, turns: 2 },
  ];
  end(g);
  assert.equal(g.turnIndex, 0);
  assert.ok(g.moves > 0);
  assert.equal(me.hp, me.maxHp - 10);
  assert.deepEqual(
    me.effects.map((e) => e.turns),
    [2, 2, 2],
  );
  end(g);
  assert.equal(me.hp, me.maxHp - 5);
  assert.deepEqual(
    me.effects.map((e) => e.turns),
    [1, 1, 1],
  );
});
test('diefstal is begrensd door de voorraad en de berryteller blijft maximaal vier', () => {
  const { g, me, foe } = duel(7, true);
  me.berries = 4;
  foe.berries = 1;
  foe.team[1].mana = 0;
  me.team[0].mana = 7;
  resolve(g);
  assert.deepEqual([me.berries, me.team[0].mana, foe.berries], [4, 1, 0]);
  assert.ok(foe.team.every((m) => m.mana === 0));
});
