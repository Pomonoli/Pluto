const { locked } = require('./powers');
const { status } = require('./effects');
const { random, matches, moves, countBonuses, swap, playable, shuffle } = require('./board');
const { arenas, families, elements, form } = require('./catalog');
const { targets, berryLimit, advance, frame, effect, resolve, startTurn, finishMove } = require('./engine');
const durations = [0, 30, 10, 15, 45, 60];
const counts = [2, 3, 4];
function roomPlayerCount({ playerCount } = {}) {
  return counts.includes(playerCount) ? playerCount : 2;
}
function drafting(game) {
  return game.picks < game.players.length * 2;
}
function normalizeRoomOptions({ moveSeconds, playerCount } = {}) {
  return {
    playerCount: roomPlayerCount({ playerCount }),
    counts,
    moveSeconds: durations.includes(moveSeconds) ? moveSeconds : 0,
    durations,
  };
}
function createGame(players, options) {
  if (
    !counts.includes(players.length) ||
    (options?.playerCount != null && options.playerCount !== players.length)
  )
    throw Error('Kies een passend aantal spelers (2, 3 of 4).');
  const { moveSeconds } = normalizeRoomOptions(options);
  const first = random(players.length);
  return {
    gameKey: 'prism-beasts',
    arena: null,
    votes: players.map((p) => (p.isNpc ? random(arenas.length) : null)),
    voteUntil: Date.now() + 30000,
    revealUntil: null,
    players: players.map(({ id, name, isNpc }, i) => {
      const hp = i === first ? 80 : 85;
      return { id, name, isNpc: !!isNpc, hp, maxHp: hp, berries: 0, movesPlayed: 0, effects: [], team: [] };
    }),
    moveSeconds,
    deadline: null,
    turnPhase: null,
    phaseUntil: null,
    awaitingPlayback: false,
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
function finishVote(game, now) {
  // Draw a ballot, keeping duplicate arena IDs at their full weight.
  game.arena = game.votes[random(game.votes.length)];
  const { frost, discount } = arenas[game.arena];
  for (const p of game.players) {
    if (frost) p.frost = true;
    if (discount) p.discount = discount;
  }
  game.voteUntil = null;
  game.nextNpcAt = game.revealUntil = now + 3000;
}
function randomPick(game, ids, tile) {
  if (tile === -1) {
    const counts = elements.map(() => 0);
    for (const p of game.players) for (const m of p.team) counts[form(m).tile]++;
    const colors = [...new Set(ids.map((id) => families[id].tile))];
    const min = Math.min(...colors.map((i) => counts[i]));
    const tied = colors.filter((i) => counts[i] === min);
    tile = tied[random(tied.length)];
  }
  const pool = ids.filter((id) => families[id].tile === tile);
  if (!pool.length) throw Error('Geen beschikbaar monster in deze kleur.');
  return pool[random(pool.length)];
}
function available(game) {
  const team = game.players[game.turnIndex].team;
  return families
    .filter(
      (f) =>
        !team.some((m) => form(m).tile === f.tile) &&
        game.players.every((p) => !p.team.some((m) => m.id === f.id)),
    )
    .map((f) => f.id);
}
// Only human turns need an announcement. NPCs use the same start hooks immediately.
function begin(game) {
  if (game.players[game.turnIndex].isNpc) return startTurn(game);
  game.turnPhase = 'intro';
  game.moves = 0;
}
function completePhase(game, now) {
  const phase = game.turnPhase;
  game.turnPhase = null;
  game.events = [];
  if (phase === 'intro') {
    startTurn(game);
    advance(game, begin);
    if (!game.gameOver && !game.turnPhase && game.events.length && !game.players[game.turnIndex].isNpc)
      game.turnPhase = 'effects';
  }
  schedule(game, now);
}
// The active client releases the clock when its animation queue drains.
// Bound the wait by the actual event list in case that client goes offline.
function schedule(game, now) {
  game.revision++;
  game.deadline = null;
  game.phaseUntil = null;
  game.awaitingPlayback = false;
  const playbackMs = game.events.reduce(
    (ms, event) =>
      ms +
      (event.type === 'attack' ? 1100 : event.type === 'clear' ? 900 : event.type === 'swap' ? 180 : 500) +
      (event.bonusMoves ?? 0) * 560,
    0,
  );
  game.nextNpcAt = now + Math.max(850, playbackMs);
  if (!game.moveSeconds || drafting(game) || game.gameOver || game.players[game.turnIndex].isNpc) return;
  if (game.turnPhase) {
    // A disconnected player must not stall a timed game.
    game.phaseUntil = now + playbackMs + 5000;
    return;
  }
  let grace = 0;
  if (game.events.length) {
    game.awaitingPlayback = true;
    grace = 1500 + playbackMs;
  }
  game.deadline = now + grace + game.moveSeconds * 1000;
}
function play(game, action, data, now = Date.now()) {
  const player = game.players[game.turnIndex];
  let { id, a, b } = data ?? {};
  if (drafting(game)) {
    const ids = available(game);
    if (action === 'randomPick') {
      if (data?.revision !== game.revision) throw Error('Deze keuze is verlopen.');
      id = randomPick(game, ids, data.tile);
    } else if (action !== 'pick' || !ids.includes(id)) throw Error('Kies een beschikbaar monster.');
    game.randomMonster = action === 'randomPick' ? id : null;
    player.team.push({ id, mana: 0, evolved: false });
    game.picks++;
    const n = game.players.length;
    const offset = Math.min(game.picks, Math.max(0, 2 * n - 1 - game.picks));
    game.turnIndex = (game.first + offset) % n;
    if (!drafting(game)) begin(game);
  } else {
    if (action === 'swap') {
      if (locked(player, a) || locked(player, b)) throw Error('Deze tegel zit vast.');
      const board = swap(game.board, a, b);
      if (!board) throw Error('Kies twee horizontaal of verticaal aangrenzende tegels.');
      game.events = [];
      game.board = board;
      if (game.freeSwap && !matches(board).length) game.freeSwap = false;
      else game.moves--;
      frame(game, { type: 'swap', a, b });
    } else if (action === 'power') {
      const m = player.team.find((m) => m.id === id);
      if (!m || player.berries < berryLimit(game)) throw Error('Onvoldoende berries of ongeldig monster.');
      if (m.evolved && status(player, 'block', id)) throw Error('Mana is geblokkeerd.');
      const branches = families[id].branches;
      let branch;
      if (branches && !m.evolved) {
        const valid = branches
          .map((b, i) =>
            b && !player.team.some((other) => other !== m && form(other).tile === b.tile) ? i : null,
          )
          .filter(Boolean);
        branch = player.isNpc ? valid[random(valid.length)] : data.branch;
        if (!valid.includes(branch)) throw Error('Kies een evolutie met een ander element dan je partner.');
      }
      game.events = [];
      player.berries -= berryLimit(game);
      game.moves--;
      if (m.evolved) {
        effect(game, { type: 'grantMana', element: form(m).tile, amount: berryLimit(game) });
        frame(game, { type: 'boost', id });
      } else {
        m.evolved = true;
        if (branch) m.branch = branch;
        frame(game, { type: 'evolve', id });
      }
    } else throw Error('Onbekende actie.');
    game.randomMonster = null;
    player.movesPlayed++;
    resolve(game);
    if (!game.gameOver) finishMove(game, begin);
  }
  schedule(game, now);
}
function handleAction(game, playerId, action, data) {
  const player = game.players[game.turnIndex];
  if (game.voteUntil != null) {
    const index = game.players.findIndex((p) => p.id === playerId && !p.isNpc);
    const vote = data?.arena;
    const now = Date.now();
    if (
      action !== 'vote' ||
      index < 0 ||
      game.votes[index] !== null ||
      now >= game.voteUntil ||
      (vote !== 'random' && !(Number.isInteger(vote) && arenas[vote]))
    )
      throw Error('Geen geldige arenastem.');
    game.votes[index] = vote === 'random' ? random(arenas.length) : vote;
    game.revision++;
    if (!game.votes.includes(null)) finishVote(game, now);
    return;
  }
  if (game.revealUntil != null) throw Error('De arena wordt onthuld.');
  if (game.gameOver || player.id !== playerId || player.isNpc) throw Error('Je bent niet aan de beurt.');
  const now = Date.now();
  if (game.turnPhase) {
    if (action !== 'ready' || data?.revision !== game.revision) throw Error('De beurt begint nog.');
    return completePhase(game, now);
  }
  if (game.deadline !== null) {
    if (data?.revision !== game.revision || now >= game.deadline) throw Error('Deze zet is verlopen.');
    if (action === 'ready' && game.awaitingPlayback) {
      game.awaitingPlayback = false;
      game.deadline = Math.min(game.deadline, now + game.moveSeconds * 1000);
      return;
    }
    if (game.awaitingPlayback && now < game.deadline - game.moveSeconds * 1000)
      throw Error('De animatie loopt nog.');
  }
  play(game, action, data, now);
}
function tick(game, now = Date.now()) {
  const p = game.players[game.turnIndex];
  if (game.gameOver) return false;
  if (game.voteUntil != null) {
    if (now < game.voteUntil && game.votes.includes(null)) return false;
    game.votes = game.votes.map((v) => v ?? random(arenas.length));
    finishVote(game, now);
    game.revision++;
    return true;
  }
  if (game.revealUntil != null) {
    if (now < game.revealUntil) return false;
    game.revealUntil = null;
    schedule(game, now);
    return true;
  }
  if (game.phaseUntil !== null && now >= game.phaseUntil) {
    completePhase(game, now);
    return true;
  }
  if (!p.isNpc) {
    if (game.deadline === null || now < game.deadline) return false;
    game.events = [];
    game.moves--;
    p.movesPlayed++;
    finishMove(game, begin);
    schedule(game, now);
    return true;
  }
  if (now < game.nextNpcAt) return false;
  if (drafting(game)) {
    const ids = available(game);
    play(game, 'pick', { id: ids[random(ids.length)] });
  } else {
    const power =
      p.team.find((m) => !m.evolved && p.berries >= berryLimit(game)) ??
      p.team.find((m) => !status(p, 'block', m.id) && p.berries >= berryLimit(game));
    // Randomize ties so a quiet board cannot trap the NPC in the same swap.
    const choices = shuffle(moves(game.board).filter(({ a, b }) => !locked(p, a) && !locked(p, b)));
    const best = choices
      .filter(({ a, b }) => game.board[a] !== game.board[b])
      .map((move) => ({
        ...move,
        value: move.runs.reduce(
          (n, { element, cells }) =>
            n +
            (p.team.some((m) => form(m).tile === element && !status(p, 'block', m.id))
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
  const { nextNpcAt, deadline, phaseUntil, votes, voteUntil, revealUntil, ...state } = game;
  const active = state.players[state.turnIndex];
  return {
    ...state,
    voting: voteUntil != null,
    revealing: revealUntil != null,
    ...(voteUntil != null && {
      arenas,
      voted: votes.map((v) => v !== null),
      myVote: votes[state.players.findIndex((p) => p.id === requesterId)],
      voteMs: Math.max(0, voteUntil - Date.now()),
    }),
    remainingMs: deadline === null ? null : Math.max(0, deadline - Date.now()),
    kind: game.gameKey,
    families,
    elements,
    available: voteUntil == null && revealUntil == null && drafting(game) ? available(game) : [],
    location: arenas[state.arena],
    ...(game.gameOver || drafting(game) ? { targetIndex: null, statusIndex: null } : targets(game)),
    turnPlayerId: voteUntil != null || revealUntil != null || game.gameOver ? null : active.id,
    canAct:
      voteUntil == null &&
      revealUntil == null &&
      !game.turnPhase &&
      !game.gameOver &&
      !active.isNpc &&
      active.id === requesterId,
    players: state.players.map((p) => ({ ...p, connected: p.isNpc || !!connected?.get(p.id) })),
  };
}
function results(game) {
  return game.players.map((p) => {
    const won = p.id === game.winnerId;
    return {
      playerId: p.id,
      placement: won ? 1 : p.placement,
      score: Number(won),
      moves: p.movesPlayed,
      won,
      outcome: won ? 'Wint' : 'Verliest',
    };
  });
}
module.exports = {
  roomPlayerCount,
  createGame,
  normalizeRoomOptions,
  handleAction,
  tick,
  serialize,
  results,
};
