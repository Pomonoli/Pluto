const { form } = require('./catalog');
const { random, shuffle } = require('./board');

function status(p, type, target) {
  return p.effects.find((e) => e.type === type && e.target === target);
}
function manaCost(p, m) {
  return Math.max(3, form(m).cost - (p.discount ?? 0)) + (status(p, 'tax', m.id)?.amount ?? 0);
}
function grant(p, m, amount) {
  if (!m || status(p, 'block', m.id)) return 0;
  const received = Math.max(0, Math.min(amount, manaCost(p, m) - m.mana));
  m.mana += received;
  return received;
}
function richest(p) {
  return p.team.reduce((a, b) => (a.mana >= b.mana ? a : b));
}
function heal(p, amount) {
  p.hp = Math.min(p.maxHp, p.hp + amount);
}
function damage(p, amount) {
  p.hp = Math.max(0, p.hp - amount);
}
// Reapplying a debuff refreshes it without multiplying its strength.
// Independent casts of tempo, healing and echoes have their own clocks.
function add(p, e, refresh = false) {
  const current = refresh && status(p, e.type, e.target);
  if (current) Object.assign(current, e);
  else p.effects.push(e);
}
function addBerries(player, amount, limit) {
  player.berries = Math.min(limit, player.berries + amount);
}
function special({ me, debuff }, m, e, free, limit) {
  const { type, amount, turns } = e;
  switch (type) {
    case 'tempo':
    case 'slow':
      add(type === 'tempo' ? me : debuff(), { type, amount, turns });
      break;
    case 'block': {
      const enemy = debuff();
      const target = enemy.team[random(enemy.team.length)].id;
      add(enemy, { type, target, moves: e.moves }, true);
      return { type, target };
    }
    case 'steal': {
      const enemy = debuff();
      const donor = richest(enemy);
      const mana = Math.min(amount, donor.mana);
      donor.mana -= mana;
      grant(me, m, mana);
      const berries = Math.min(amount, enemy.berries);
      enemy.berries -= berries;
      addBerries(me, berries, limit);
      return { type, target: donor.id, mana, berries };
    }
    case 'berries':
      addBerries(me, amount, limit);
      break;
    case 'regen':
      add(me, { type, amount, turns });
      break;
    case 'partner': {
      const partner = me.team.find((other) => other !== m);
      if (partner) return { type, target: partner.id, amount: grant(me, partner, amount) };
      break;
    }
    case 'tax': {
      const enemy = debuff();
      const targets = shuffle(enemy.team.map((other) => other.id)).slice(0, e.targets);
      for (const target of targets) add(enemy, { type, target, amount, turns }, true);
      return { type, targets };
    }
    case 'curse':
      add(debuff(), { type, amount, turns }, true);
      break;
    case 'echo':
      if (free) return;
      add(me, { ...e, target: m.id, evolved: m.evolved, turns: 1 });
      break;
    default:
      throw Error('Onbekend effect');
  }
  return { type };
}
module.exports = { status, manaCost, grant, richest, heal, damage, special, add, addBerries };
