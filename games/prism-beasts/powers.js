// Skill handlers run on the server. Marks belong to board positions and are
// consumed by the first match there, regardless of who makes the match.
const { random, shuffle, W } = require('./board');
const { form } = require('./catalog');
const { add, status, grant, richest, heal, damage, addBerries } = require('./effects');

function mark(game, kind, count, amount) {
  const cells = shuffle(game.board.map((_, i) => i).filter((i) => !game.marks?.[i])).slice(0, count);
  game.marks ??= {};
  for (const i of cells) game.marks[i] = { kind, amount };
  return cells;
}
function claimMarks(game, claimed, me, enemy) {
  for (const i of claimed.keys()) {
    const mark = game.marks?.[i];
    if (!mark) continue;
    delete game.marks[i];
    if (mark.kind === 'illusion') grant(me, me.team.find((m) => m.mana === 0) ?? me.team[0], 1);
    else damage(enemy, mark.amount);
  }
}
function locked(p, i) {
  return status(p, 'web')?.cells.includes(i);
}
function power(game, { me, defender, debuff }, m, e, apply, show, limit, hit) {
  const { type, amount: n, turns } = e;

  const buff = (p, kind = type, amount = n, duration = turns) =>
    add(p, { type: kind, amount, turns: duration }, true);
  const cells = game.board.map((_, i) => i);
  const matching = (tile) => cells.filter((i) => game.board[i] === tile);
  const take = (indices) => {
    if (indices.length) apply({ type: 'gather', cells: indices });
  };
  const stamp = (kind, count, value) => show({ type: 'convert', cells: mark(game, kind, count, value) });
  const odd = m.casts % 2 === 1;
  switch (type) {
    case 'burn':
    case 'trap':
    case 'leak':
    case 'expose':
    case 'confuse':
      buff(debuff());
      break;
    case 'shield':
    case 'reflect':
    case 'dodge':
      buff(me, type, n, 2);
      break;
    case 'flow':
    case 'fury':
    case 'follow':
      buff(me);
      break;
    case 'fountain':
      add(me, { ...e, target: m.id }, true);
      break;
    case 'brand':
    case 'frost':
      stamp(type, n, type === 'brand' ? 3 : 2);
      break;
    case 'resonance':
    case 'slime': {
      const old = cells.filter((i) => game.marks?.[i]?.kind === type);
      hit(Math.min(old.length, 6) * 2);
      old.forEach((i) => delete game.marks[i]);
      take(old);
      stamp(type, n, 2);
      break;
    }
    case 'absorb': {
      const enemy = debuff();
      if (defender.effects.length) hit(4);
      for (let i = 0; i < n; i++) {
        const donor = richest(enemy);
        if (!donor.mana) break;
        donor.mana--;
        grant(me, m, 1);
      }
      break;
    }
    case 'moon':
      if (defender.hp - (m.evolved ? 20 : 15) <= defender.maxHp / 2) hit(n);
      break;
    case 'sweep': {
      const row = random(5),
        col = random(W);
      apply({
        type: 'erase',
        cells: cells.filter((i) => Math.floor(i / W) === row || (n === 2 && i % W === col)),
      });
      break;
    }
    case 'tide': {
      const blue = shuffle(matching(2)).slice(0, n);
      // Do not refill the whole bar with the attack that spent it.
      if (blue.length) apply({ type: 'gather', cells: blue, cap: 2 });
      else apply({ type: 'convertTiles', element: 2, amount: 2 });
      break;
    }
    case 'growth':
      hit(Math.min(4, m.casts - 1) * n);
      break;
    case 'rage':
      if (me.hp <= me.maxHp / 2) hit(n);
      break;
    case 'shift':
      if (odd) hit(n);
      else grant(me, m, 2);
      break;
    case 'ammo':
      hit(n * Math.min(6, matching(form(m).tile).length));
      break;
    case 'convertBerry':
      apply({ type: 'convertTiles', element: 5, amount: n });
      break;
    case 'luck':
      if (me.hp < defender.hp) addBerries(me, n, limit);
      break;
    case 'offer':
      hit(n * me.berries);
      me.berries = 0;
      break;
    case 'rob': {
      const enemy = debuff();
      const berries = Math.min(n, enemy.berries);
      enemy.berries -= berries;
      addBerries(me, berries, limit);
      break;
    }
    case 'harvest': {
      const berries = matching(5);
      heal(me, n * Math.max(0, berries.length + me.berries - limit));
      take(berries);
      break;
    }
    case 'switchMode':
      if (odd) apply({ type: 'tempo', amount: 1, turns: n });
      else hit(6 * n);
      break;
    case 'web':
      add(debuff(), { ...e, cells: shuffle(cells).slice(0, n) }, true);
      break;
    case 'prism': {
      const tile = game.board[17];
      if (tile === 1) heal(me, n * 2);
      else if (tile === 2) grant(me, m, 2);
      else if (tile === 3) buff(me, 'tempo', 1, 1);
      else if (tile === 5) addBerries(me, 1, limit);
      else hit(n * 2);
      break;
    }
    case 'dream':
      if (n === 25 && !odd) hit(20);
      else heal(me, n);
      break;
    case 'charge': {
      const level = 1 + ((m.casts - 1) % 3);
      hit(n * level);
      heal(me, n * level);
      grant(me, m, level);
      break;
    }
    case 'illusion':
      if (odd) stamp(type, n, 1);
      else apply({ type: 'drainMana', amount: n });
      break;
    case 'seal': {
      const enemy = debuff();
      for (const target of shuffle([...enemy.team]).slice(0, n)) {
        target.mana = Math.max(0, target.mana - 2);
        add(enemy, { type: 'block', moves: 2, target: target.id }, true);
      }
      break;
    }
    default:
      return false;
  }
  return true;
}
module.exports = { power, claimMarks, locked, mark };
