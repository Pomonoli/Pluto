const { status } = require('./effects');
const { random, moves, countBonuses, swap, playable, shuffle } = require('./board');
const { arenas, families, elements } = require('./catalog');
const { cost, frame, effect, resolve, startTurn, finishMove } = require('./engine');
function normalizeRoomOptions({ arena } = {}) {
  const choices = arenas.map((a) => a.name);
  return { arena: choices.includes(arena) ? arena : 'Random', choices };
}
function createGame(players, options) {
  if (players.length !== 2) throw Error('Prism Beasts vereist twee spelers.');
  const choice = normalizeRoomOptions(options).arena;
  const first = random(2);
  return {
    gameKey: 'prism-beasts',
    arena: choice === 'Random' ? random(arenas.length) : arenas.findIndex((a) => a.name === choice),
    players: players.map(({ id, name, isNpc }, i) => {
      const hp = i === first ? 80 : 85;
      return { id, name, isNpc: !!isNpc, hp, maxHp: hp, berries: 0, movesPlayed: 0, effects: [], team: [] };
    }),
    first,
    turnIndex: first,
    picks: 0,
    board: playable(),
    moves: 2,
    gameOver: false,
    winnerId: null,
    resultText: '',
    events: [],
    revision: 0,
    nextNpcAt: Date.now() + 1400,
  };
}
function available(game) {
  const team = game.players[game.turnIndex].team;
  return families
    .filter(
      (f) =>
        !team.some((m) => families[m.id].tile === f.tile) &&
        game.players.every((p) => !p.team.some((m) => m.id === f.id)),
    )
    .map((f) => f.id);
}
function play(game, action, data) {
  const player = game.players[game.turnIndex];
  const { id, a, b } = data ?? {};
  if (game.picks < 4) {
    if (action !== 'pick' || !available(game).includes(id)) throw Error('Kies een beschikbaar monster.');
    player.team.push({ id, mana: 0, evolved: false });
    game.picks++;
    game.turnIndex = game.picks < 3 ? 1 - game.first : game.first;
    if (game.picks === 4) startTurn(game);
  } else {
    if (action === 'swap') {
      const board = swap(game.board, a, b);
      if (!board) throw Error('Kies twee horizontaal of verticaal aangrenzende tegels.');
      game.events = [];
      game.board = board;
      game.moves--;
      frame(game, { type: 'swap', a, b });
    } else if (action === 'power') {
      const m = player.team.find((m) => m.id === id);
      if (!m || player.berries < cost(game, m)) throw Error('Onvoldoende berries of ongeldig monster.');
      if (m.evolved && status(player, 'block', id)) throw Error('Mana is geblokkeerd.');
      game.events = [];
      player.berries -= cost(game, m);
      game.moves--;
      if (m.evolved) {
        effect(game, { type: 'grantMana', element: families[id].tile, amount: 4 });
        frame(game, { type: 'boost', id });
      } else {
        m.evolved = true;
        frame(game, { type: 'evolve', id });
      }
    } else throw Error('Onbekende actie.');
    player.movesPlayed++;
    resolve(game);
    if (!game.gameOver) finishMove(game);
  }
  game.revision++;
  game.nextNpcAt = Date.now() + Math.min(3600, 850 + game.events.length * 195);
}
function handleAction(game, playerId, action, data) {
  const player = game.players[game.turnIndex];
  if (game.gameOver || player.id !== playerId || player.isNpc) throw Error('Je bent niet aan de beurt.');
  play(game, action, data);
}
function tick(game, now = Date.now()) {
  const p = game.players[game.turnIndex];
  if (game.gameOver || !p.isNpc || now < game.nextNpcAt) return false;
  if (game.picks < 4) {
    const ids = available(game);
    play(game, 'pick', { id: ids[random(ids.length)] });
  } else {
    const power =
      p.team.find((m) => !m.evolved && p.berries >= cost(game, m)) ??
      p.team.find((m) => !status(p, 'block', m.id) && p.berries >= cost(game, m));
    // Randomize ties so a quiet board cannot trap the NPC in the same swap.
    const choices = shuffle(moves(game.board));
    const best = choices
      .filter(({ a, b }) => game.board[a] !== game.board[b])
      .map((move) => ({
        ...move,
        value: move.runs.reduce(
          (n, { element, cells }) =>
            n +
            (p.team.some((m) => families[m.id].tile === element && !status(p, 'block', m.id))
              ? cells.length * 3
              : element === 5
                ? 5
                : arenas[game.arena].match?.element === element
                  ? 6
                  : 1),
          30 * countBonuses(move.runs),
        ),
      }))
      .sort((a, b) => b.value - a.value)[0] ?? { ...choices[0], value: 0 };
    if (power && best.value < 30) play(game, 'power', power);
    else play(game, 'swap', best);
  }
  return true;
}
function serialize(game, requesterId, connected) {
  const { nextNpcAt, ...state } = game;
  const active = state.players[state.turnIndex];
  return {
    ...state,
    kind: game.gameKey,
    families,
    elements,
    available: game.picks < 4 ? available(game) : [],
    location: arenas[state.arena],
    turnPlayerId: game.gameOver ? null : active.id,
    canAct: !game.gameOver && !active.isNpc && active.id === requesterId,
    players: state.players.map((p) => ({ ...p, connected: p.isNpc || !!connected?.get(p.id) })),
  };
}
function results(game) {
  return game.players.map((p) => {
    const won = p.id === game.winnerId;
    return {
      playerId: p.id,
      placement: won ? 1 : 2,
      score: Number(won),
      moves: p.movesPlayed,
      won,
      outcome: won ? 'Wint' : 'Verliest',
    };
  });
}
module.exports = { createGame, normalizeRoomOptions, handleAction, tick, serialize, results };
