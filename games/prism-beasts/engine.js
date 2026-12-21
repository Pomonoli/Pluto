const { families, arenas } = require('./catalog');
const { matches, countBonuses, refill, shuffle, random, W, H } = require('./board');

function cost(game, monster) {
  return monster.evolved ? 4 : (arenas[game.arena].evolve ?? 4);
}
function frame(game, event) {
  game.events.push({
    ...event,
    actor: game.turnIndex,
    board: game.board.slice(),
    players: structuredClone(game.players),
    moves: game.moves,
  });
}
function clear(game, cells, energy = [], bonusMoves = 0) {
  const drops = refill(game.board, new Set(cells));
  frame(game, { type: 'clear', cells, drops, energy, bonusMoves });
}
function effect(game, e) {
  const me = game.players[game.turnIndex],
    enemy = game.players[1 - game.turnIndex];
  const board = game.board,
    indices = board.map((_, i) => i);
  switch (e.type) {
    case 'damage':
      enemy.hp = Math.max(0, enemy.hp - e.amount);
      break;
    case 'heal':
      me.hp = Math.min(me.maxHp, me.hp + e.amount);
      break;
    case 'extraMove':
      game.moves += e.amount;
      break;
    case 'grantMana': {
      const target = me.team.find((m) => m.id === e.element);
      if (target) target.mana = Math.min(families[target.id].cost, target.mana + e.amount);
      break;
    }
    case 'drainMana':
      for (let i = 0; i < e.amount; i++) {
        const target = enemy.team.reduce((a, b) => (a.mana >= b.mana ? a : b));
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
    default:
      throw Error('Onbekend effect');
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
  // Each cascade grants one batch per element, including intersecting runs only once.
  const amounts = new Map();
  for (const element of claimed.values()) amounts.set(element, (amounts.get(element) ?? 0) + 1);
  for (const [element, amount] of amounts) {
    if (element === 5) me.berries = Math.min(4, me.berries + amount);
    else effect(game, { type: 'grantMana', element, amount });
  }
  clear(game, [...claimed.keys()], [...claimed], bonusMoves);
}
function resolve(game) {
  const me = game.players[game.turnIndex],
    enemy = game.players[1 - game.turnIndex];
  while (enemy.hp) {
    // Spend full bars before the next cascade can award fresh mana.
    const m = me.team.find((m) => m.mana >= families[m.id].cost);
    if (!m) {
      const runs = matches(game.board);
      if (!runs.length) break;
      collect(game, runs);
      continue;
    }
    const family = families[m.id];
    m.mana = 0;
    frame(game, { type: 'attack', id: m.id });
    for (const e of family.skills[Number(m.evolved)]) effect(game, e);
    frame(game, { type: 'hit', id: m.id });
  }
  if (!enemy.hp) {
    game.gameOver = true;
    game.winnerId = me.id;
    game.resultText = me.name + ' wint!';
  }
}
function startTurn(game) {
  game.moves = 2;
  const start = arenas[game.arena].start;
  if (start) {
    effect(game, start);
    resolve(game);
  }
}
module.exports = { cost, frame, effect, resolve, startTurn };
