const draftGame = require('./prism-beasts-fixture');
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeRoomOptions,
  handleAction,
  tick,
  serialize,
} = require('../games/prism-beasts/server');
const { moves } = require('../games/prism-beasts/board');
function duel(t, moveSeconds = 30) {
  let now = 100000;
  t.mock.method(Date, 'now', () => now);
  const g = draftGame(
    [
      { id: 'a', name: 'Ada' },
      { id: 'b', name: 'Bo' },
    ],
    { arena: 'Coral Coast', moveSeconds },
  );
  function act(action, data = {}) {
    handleAction(g, g.players[g.turnIndex].id, action, { revision: g.revision, ...data });
  }
  for (const id of [1, 2, 4, 0]) {
    assert.equal(g.deadline, null);
    act('pick', { id });
  }
  act('ready');
  function advance(ms) {
    now += ms;
    return tick(g, now);
  }
  return { g, act, advance, player: g.players[g.first] };
}
test('timer is optioneel en beperkt tot de lobbykeuzes', (t) => {
  assert.equal(normalizeRoomOptions().moveSeconds, 0);
  assert.equal(normalizeRoomOptions({ moveSeconds: -1 }).moveSeconds, 0);
  assert.equal(normalizeRoomOptions().durations[1], 30);
  const { g, advance } = duel(t, 0);
  assert.equal(advance(120000), false);
  assert.equal(serialize(g, 'a').remainingMs, null);
});
test('een timeout kost één zet, verwerkt beurtstatussen en verandert geen tegels', (t) => {
  const { g, advance, player, act } = duel(t);
  player.effects.push({ type: 'block', moves: 3, target: 1 });
  const board = g.board.slice();
  assert.equal(advance(29999), false);
  assert.equal(advance(1), true);
  assert.equal(g.moves, 1);
  assert.equal(g.turnIndex, g.first);
  assert.equal(player.effects[0].moves, 2);
  assert.deepEqual(g.board, board);
  assert.throws(() => act('swap', { a: 0, b: 1, revision: 4 }));
  assert.equal(advance(30000), true);
  assert.equal(g.moves, 0);
  assert.notEqual(g.turnIndex, g.first);
  assert.equal(serialize(g, 'b').remainingMs, null);
  act('ready');
  assert.equal(g.moves, 2);
  assert.equal(serialize(g, 'b').remainingMs, 30000);
});
test('na een stille wissel loopt de klok pas na afspelen, reconnect of dubbel ready verlengt niets', (t) => {
  const { g, advance, act, player } = duel(t);
  advance(29000);
  act(
    'swap',
    moves(g.board).find((m) => !m.runs.length),
  );
  assert.throws(() => act('swap', { a: 0, b: 1 }));
  assert.throws(() => handleAction(g, g.players[1 - g.first].id, 'ready', { revision: g.revision }));
  advance(350);
  act('ready');
  assert.equal(serialize(g, player.id).remainingMs, 30000);
  advance(8500);
  assert.throws(() => act('ready'));
  assert.equal(serialize(g, player.id).remainingMs, 21500);
  assert.equal(advance(21500), true);
  assert.notEqual(g.turnIndex, g.first);
});
test('cascades en bonuszetten krijgen na de laatste animatie de volledige tijd', (t) => {
  const { g, advance, act } = duel(t);
  g.board = Array.from('50454342311415330520545334205125201', Number);
  act('swap', { a: 14, b: 21 });
  act('ready');
  advance(29999);
  const draws = [1, 2, 3, 4];
  t.mock.method(Math, 'random', () => draws.shift() / 6);
  act('swap', { a: 15, b: 22 });
  assert.equal(g.events[1].matched, true);
  assert.equal(g.events[1].bonusMoves, 1);
  assert.equal(advance(1300), false);
  act('ready');
  assert.equal(advance(29999), false);
  assert.equal(advance(1), true);
});
test('zonder afspeelbevestiging verloopt de klok alsnog, ook na een evolutie', (t) => {
  const { g, advance, act, player } = duel(t, 10);
  player.berries = 4;
  act('power', { id: 1 });
  assert.equal(g.awaitingPlayback, true);
  assert.equal(advance(10000), false);
  assert.equal(advance(5000), true);
  assert.notEqual(g.turnIndex, g.first);
});
test('een te late actie voor de volgende servertick wordt afgewezen', (t) => {
  const { g, act } = duel(t);
  g.deadline = Date.now();
  assert.throws(() => act('swap', { a: 0, b: 1 }));
  assert.equal(g.moves, 2);
});
