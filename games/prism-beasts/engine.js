const { status, manaCost, grant, richest, heal, damage, special, addBerries } = require('./effects');
const { power, claimMarks, mark } = require('./powers');
const { families, arenas, form } = require('./catalog');
const { matches, countBonuses, refill, shuffle, random, W, H } = require('./board');

// Commit eliminations only after a whole skill or cascade step. Its secondary
// effects and animation frames must still point at the original defender.
function nextIndex({ players, turnIndex }, direction = 1) {
  for (let step = 1; step < players.length; step++) {
    const index = (turnIndex + direction * step + players.length) % players.length;
    if (!players[index].placement) return index;
  }
  return null;
}
function targets(game) {
  return { targetIndex: nextIndex(game), statusIndex: nextIndex(game, -1) };
}
// Share the same recipients across nested effects. Record actual targeting
// for playback, including conditional powers that only sometimes drain mana.
function recipients(game, cast) {
  const { targetIndex, statusIndex } = cast ?? targets(game);
  return {
    me: game.players[game.turnIndex],
    defender: game.players[targetIndex],
    debuff() {
      if (cast) cast.hasDebuff = true;
      return game.players[statusIndex];
    },
  };
}
function settle(game) {
  const active = game.players.filter((p) => !p.placement);
  const defeated = active.find((p) => !p.hp);
  if (!defeated) return;
  defeated.placement = active.length;
  defeated.effects = [];
  // A defeated monster can lose its tax while carrying more than its normal capacity.
  for (const m of defeated.team) m.mana = Math.min(m.mana, manaCost(defeated, m));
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
    ...targets(game),
    board: game.board.slice(),
    marks: { ...game.marks },
    players: structuredClone(game.players),
    moves: game.moves,
  });
  return game.events.at(-1);
}
function clear(game, cells, energy = [], bonusMoves = 0, matched = false) {
  const drops = refill(game.board, new Set(cells));
  frame(game, { type: 'clear', cells, drops, energy, bonusMoves, matched });
}
function effect(game, e, source, free = false, strike, recipientsForCast = recipients(game)) {
  const { me, defender, debuff } = recipientsForCast;
  // Negative tempo is a self-cost only in the original duel mode.
  if (e.type === 'tempo' && e.amount < 0 && game.players.length > 2) e = { ...e, type: 'slow' };
  const board = game.board,
    indices = board.map((_, i) => i);
  switch (e.type) {
    case 'damage':
      if (strike) strike(e.amount);
      else damage(defender, e.amount);
      break;
    case 'heal':
      heal(me, e.amount);
      break;
    case 'extraMove':
      game.moves += e.amount;
      break;
    case 'grantMana': {
      const target = me.team.find((m) => form(m).tile === e.element);
      grant(me, target, e.amount);
      break;
    }
    case 'drainMana': {
      const enemy = debuff();
      for (let i = 0; i < e.amount; i++) {
        const target = richest(enemy);
        if (target.mana) target.mana--;
      }
      break;
    }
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
    case 'erase':
      clear(game, e.cells);
      break;
    case 'gather': {
      const cells = e.cells ?? shuffle(indices).slice(0, e.amount);
      const claimed = new Map(cells.map((i) => [i, board[i]]));
      award(me, claimed, berryLimit(game), e.cap);
      clear(game, cells, [...claimed]);
      break;
    }
    default:
      if (
        source &&
        power(
          game,
          recipientsForCast,
          source,
          e,
          (child) => effect(game, child, source, free, strike, recipientsForCast),
          (event) => frame(game, event),
          berryLimit(game),
          strike,
        )
      )
        return;
      return special(recipientsForCast, source, e, free, berryLimit(game));
  }
}
function collect(game, runs) {
  const arena = arenas[game.arena],
    me = game.players[game.turnIndex];
  const bonusMoves = countBonuses(runs);
  if (bonusMoves) effect(game, { type: 'extraMove', amount: bonusMoves });
  const claimed = new Map();
  for (const { element, cells } of runs) {
    if (arena.marsh && !game.healed && element < 5 && !me.team.some((m) => form(m).tile === element)) {
      heal(me, 3);
      game.healed = true;
    }
    if (arena.match?.element === element) effect(game, arena.match.effect);
    for (const i of cells) if (!claimed.has(i)) claimed.set(i, element);
  }
  claimMarks(game, claimed, me, game.players[nextIndex(game)]);
  const flow = status(me, 'flow');
  if (flow)
    for (const m of me.team) if (runs.some((r) => r.element === form(m).tile)) grant(me, m, flow.amount);
  award(me, claimed, berryLimit(game));
  clear(game, [...claimed.keys()], [...claimed], bonusMoves, true);
}
function award(me, claimed, limit, cap = Infinity) {
  // Each cascade grants one batch per element, including intersecting runs only once.
  const amounts = new Map();
  for (const element of claimed.values()) amounts.set(element, (amounts.get(element) ?? 0) + 1);
  for (const [element, amount] of amounts) {
    if (element === 5) addBerries(me, amount, limit);
    else
      grant(
        me,
        me.team.find((m) => form(m).tile === element),
        Math.min(amount, cap),
      );
  }
}

function attack(game, m, echo) {
  game.attacked = true;
  if (!echo) m.mana = 0;
  const stage = m.branch ?? Number(echo?.evolved ?? m.evolved);
  m.casts = (m.casts ?? 0) + 1;
  const cast = frame(game, { type: 'attack', id: m.id, stage, free: !!echo, hasDebuff: false });
  const targetsForCast = recipients(game, cast);
  const { me, defender: enemy } = targetsForCast;
  const actions = [];
  let raw = 0;
  const follow = status(me, 'follow'),
    confused = status(me, 'confuse');
  const bonus =
    (follow?.amount ?? 0) + (status(me, 'fury')?.amount ?? 0) + (status(enemy, 'expose')?.amount ?? 0);
  for (const e of families[m.id].skills[stage]) {
    const action = effect(game, e, m, !!echo, (n) => (raw += n), targetsForCast);
    if (action) actions.push(action);
  }
  cast.hasDamage = raw > 0;
  if (cast.hasDamage) {
    const dodge = status(enemy, 'dodge');
    let loss = Math.max(0, raw + bonus - (confused ? 5 : 0));
    if (enemy.frost) {
      loss = Math.max(0, loss - 5);
      enemy.frost = false;
    }
    if (dodge) {
      loss = 0;
      dodge.amount--;
    }
    for (const kind of ['shield', 'reflect']) {
      const shield = status(enemy, kind);
      if (!shield) continue;
      const blocked = Math.min(shield.amount, loss);
      loss -= blocked;
      shield.amount -= blocked;
      if (kind === 'reflect') damage(me, blocked);
    }
    enemy.effects = enemy.effects.filter(
      (e) => !['shield', 'reflect', 'dodge'].includes(e.type) || e.amount > 0,
    );
    // Reflection cannot knock both sides out at once.
    enemy.hp = Math.max(me.hp ? 0 : 1, enemy.hp - loss);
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
  game.freeSwap = !!arenas[game.arena].freeSwap;
  game.attacked = game.healed = false;
  if (arenas[game.arena].frost) p.frost = true;
  expire(p, 'turns', ['shield', 'reflect', 'dodge']);
  const springs = p.effects.filter((e) => e.type === 'fountain');
  expire(p, 'turns', ['fountain']);
  for (const e of springs) for (const m of p.team) if (e.amount === 2 || m.id === e.target) grant(p, m, 1);
  const slime = Object.values(game.marks ?? {}).filter((m) => m.kind === 'slime').length;

  const shifts = p.effects.filter((e) => e.type === 'tempo' || e.type === 'slow');
  const repeats = p.effects.filter((e) => e.type === 'echo');
  game.moves = Math.max(0, 2 + shifts.reduce((sum, e) => sum + e.amount, 0));
  if (slime && slime < 7) frame(game, { type: 'convert', cells: mark(game, 'slime', 1, 2) });
  expire(p, 'turns', ['tempo', 'slow', 'echo']);
  if (shifts.length || repeats.length || springs.length)
    frame(game, { type: 'start', change: game.moves - 2, bonusMoves: Math.max(0, game.moves - 2) });
  if (springs.length) {
    resolve(game);
    if (game.gameOver || !p.hp) return;
  }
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
  const trap = status(actor, 'trap');
  if (trap && actor.hp && !game.gameOver) {
    damage(actor, trap.amount);
    frame(game, { type: 'tick' });
    settle(game);
  }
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
    // Resolve full mana before ticking durations: a cast may extend this turn.
    if (p.hp && arenas[game.arena].amber && !game.attacked) {
      const lowest = Math.min(...p.team.map((m) => m.mana));
      const tied = p.team.filter((m) => m.mana === lowest);
      if (grant(p, tied[random(tied.length)], 1)) {
        frame(game, { type: 'end' });
        resolve(game);
        if (game.gameOver || (p.hp && game.moves > 0)) return;
      }
    }
    const burn = status(p, 'burn'),
      leak = status(p, 'leak');
    if (leak)
      for (let i = 0; i < leak.amount; i++) {
        const donor = richest(p);
        if (donor.mana) donor.mana--;
      }
    if (burn) {
      damage(p, burn.amount);
      frame(game, { type: 'tick' });
      settle(game);
      if (game.gameOver) return;
    }
    const regen = p.effects.filter((e) => e.type === 'regen');
    for (const e of regen) heal(p, e.amount);
    expire(p, 'turns', [
      'tax',
      'curse',
      'regen',
      'leak',
      'burn',
      'trap',
      'confuse',
      'expose',
      'web',
      'fury',
      'follow',
      'flow',
    ]);
    if (regen.length || taxed) frame(game, { type: 'end', healing: !!regen.length });
    game.turnIndex = nextIndex(game);
    begin(game);
    if (game.turnPhase) return;
  }
}
module.exports = { nextIndex, targets, berryLimit, advance, frame, effect, resolve, startTurn, finishMove };
