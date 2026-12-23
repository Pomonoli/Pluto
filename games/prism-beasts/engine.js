const { status, manaCost, grant, richest, heal, damage, special, addBerries } = require('./effects');
const { families, arenas } = require('./catalog');
const { matches, countBonuses, refill, shuffle, random, W, H } = require('./board');

// Commit eliminations only after a whole skill or cascade step. Its secondary
// effects and animation frames must still point at the original defender.
function nextIndex({ players, turnIndex }) {
  for (let step = 1; step < players.length; step++) {
    const index = (turnIndex + step) % players.length;
    if (!players[index].placement) return index;
  }
  return null;
}
function settle(game) {
  const active = game.players.filter((p) => !p.placement);
  const defeated = active.find((p) => !p.hp);
  if (!defeated) return;
  defeated.placement = active.length;
  defeated.effects = [];
  if (active.length === 2) {
    const winner = active.find((p) => p.hp);
    game.gameOver = true;
    game.winnerId = winner.id;
    game.resultText = winner.name + ' wint!';
  }
}
function berryLimit(game) {
  return arenas[game.arena].berryLimit;
}
function frame(game, event) {
  game.events.push({
    ...event,
    actor: game.turnIndex,
    targetIndex: nextIndex(game),
    board: game.board.slice(),
    players: structuredClone(game.players),
    moves: game.moves,
  });
}
function clear(game, cells, energy = [], bonusMoves = 0, matched = false) {
  const drops = refill(game.board, new Set(cells));
  frame(game, { type: 'clear', cells, drops, energy, bonusMoves, matched });
}
function effect(game, e, source, free = false) {
  const me = game.players[game.turnIndex],
    enemy = game.players[nextIndex(game)];
  const board = game.board,
    indices = board.map((_, i) => i);
  switch (e.type) {
    case 'damage':
      damage(enemy, e.amount);
      break;
    case 'heal':
      heal(me, e.amount);
      break;
    case 'extraMove':
      game.moves += e.amount;
      break;
    case 'grantMana': {
      const target = me.team.find((m) => families[m.id].tile === e.element);
      grant(me, target, e.amount);
      break;
    }
    case 'drainMana':
      for (let i = 0; i < e.amount; i++) {
        const target = richest(enemy);
        if (target.mana) target.mana--;
      }
      break;
    case 'removeTiles': {
      const x = random(W - e.width + 1),
        y = random(H - e.height + 1);
      clear(
        game,
        indices.filter(
          (i) =>
            i % W >= x && i % W < x + e.width && Math.floor(i / W) >= y && Math.floor(i / W) < y + e.height,
        ),
      );
      break;
    }
    case 'convertTiles': {
      const cells = shuffle(indices.filter((i) => board[i] !== e.element)).slice(0, e.amount);
      cells.forEach((i) => (board[i] = e.element));
      frame(game, { type: 'convert', cells });
      break;
    }
    case 'shuffleElement': {
      const from = indices.filter((i) => board[i] === e.element);
      const to = shuffle(indices.filter((i) => board[i] !== e.element)).slice(0, from.length);
      to.forEach((j, k) => {
        board[from[k]] = board[j];
        board[j] = e.element;
      });
      frame(game, { type: 'convert', cells: [...from, ...to] });
      break;
    }
    case 'wild': {
      const cell = shuffle(indices).find((i) => board[i] !== 6);
      if (cell !== undefined) {
        board[cell] = 6;
        frame(game, { type: 'convert', cells: [cell] });
      }
      break;
    }
    case 'gather': {
      const cells = shuffle(indices).slice(0, e.amount);
      const claimed = new Map(cells.map((i) => [i, board[i]]));
      award(me, claimed, berryLimit(game));
      clear(game, cells, [...claimed]);
      break;
    }
    default:
      return special(me, enemy, source, e, free, berryLimit(game));
  }
}
function collect(game, runs) {
  const arena = arenas[game.arena],
    me = game.players[game.turnIndex];
  const bonusMoves = countBonuses(runs);
  if (bonusMoves) effect(game, { type: 'extraMove', amount: bonusMoves });
  const claimed = new Map();
  for (const { element, cells } of runs) {
    if (arena.match?.element === element) effect(game, arena.match.effect);
    for (const i of cells) if (!claimed.has(i)) claimed.set(i, element);
  }
  award(me, claimed, berryLimit(game));
  clear(game, [...claimed.keys()], [...claimed], bonusMoves, true);
}
function award(me, claimed, limit) {
  // Each cascade grants one batch per element, including intersecting runs only once.
  const amounts = new Map();
  for (const element of claimed.values()) amounts.set(element, (amounts.get(element) ?? 0) + 1);
  for (const [element, amount] of amounts) {
    if (element === 5) addBerries(me, amount, limit);
    else
      grant(
        me,
        me.team.find((m) => families[m.id].tile === element),
        amount,
      );
  }
}

function attack(game, m, echo) {
  const me = game.players[game.turnIndex],
    enemy = game.players[nextIndex(game)];
  if (!echo) m.mana = 0;
  frame(game, { type: 'attack', id: m.id, free: !!echo });
  const actions = [];
  for (const e of families[m.id].skills[Number(echo?.evolved ?? m.evolved)]) {
    const action = effect(game, e, m, !!echo);
    if (action) actions.push(action);
  }
  const curse = status(me, 'curse');
  if (curse && enemy.hp) {
    damage(me, curse.amount);
    actions.push({ type: 'backlash' });
  }
  frame(game, { type: 'hit', id: m.id, actions });
}
function resolve(game) {
  const me = game.players[game.turnIndex];
  while (!game.gameOver) {
    settle(game);
    if (game.gameOver || !me.hp) return;
    // Spend full bars before the next cascade can award fresh mana.
    const m = me.team.find((m) => m.mana >= manaCost(me, m));
    if (m) {
      attack(game, m);
      continue;
    }
    const runs = matches(game.board);
    if (!runs.length) break;
    collect(game, runs);
  }
}
function expire(p, clock, types) {
  for (const e of p.effects) if (types.includes(e.type)) e[clock]--;
  p.effects = p.effects.filter((e) => (e[clock] ?? 1) > 0);
}
function startTurn(game) {
  const p = game.players[game.turnIndex];
  const shifts = p.effects.filter((e) => e.type === 'tempo' || e.type === 'slow');
  const repeats = p.effects.filter((e) => e.type === 'echo');
  game.moves = Math.max(0, 2 + shifts.reduce((sum, e) => sum + e.amount, 0));
  expire(p, 'turns', ['tempo', 'slow', 'echo']);
  if (shifts.length || repeats.length)
    frame(game, { type: 'start', change: game.moves - 2, bonusMoves: Math.max(0, game.moves - 2) });
  for (const echo of repeats) {
    if (p.hp <= echo.threshold || Math.random() < echo.chance) {
      attack(
        game,
        p.team.find((m) => m.id === echo.target),
        echo,
      );
      resolve(game);
      if (game.gameOver || !p.hp) return;
    }
  }
  const start = arenas[game.arena].start;
  if (start) {
    effect(game, start);
    resolve(game);
  } else if (matches(game.board).length) {
    // A fatal backlash can leave a newly converted board unresolved.
    resolve(game);
  }
}
function finishMove(game, begin = startTurn) {
  const actor = game.players[game.turnIndex];
  expire(actor, 'moves', ['block']);
  advance(game, begin);
}
function advance(game, begin) {
  // A stacked penalty can skip a turn. Run its normal start and end hooks.
  while (!game.gameOver && (!game.players[game.turnIndex].hp || game.moves === 0)) {
    const p = game.players[game.turnIndex];
    const taxed = p.effects.some((e) => e.type === 'tax' && e.turns === 1);
    if (taxed) {
      // Only remove due taxes now. The resulting attack can extend this
      // turn, so other durations must not tick until the turn really ends.
      p.effects = p.effects.filter((e) => e.type !== 'tax' || e.turns !== 1);
      resolve(game);
      if (game.gameOver || (p.hp && game.moves > 0)) return;
    }
    const regen = p.effects.filter((e) => e.type === 'regen');
    for (const e of regen) heal(p, e.amount);
    expire(p, 'turns', ['tax', 'curse', 'regen']);
    if (regen.length || taxed) frame(game, { type: 'end', healing: !!regen.length });
    game.turnIndex = nextIndex(game);
    begin(game);
    if (game.turnPhase) return;
  }
}
module.exports = { nextIndex, berryLimit, advance, frame, effect, resolve, startTurn, finishMove };
