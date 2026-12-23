import { announce, volley } from './signature.js';
import { strike, impact, combo } from './particles.js';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function fly(root, source, target, color, kind = 'spark', duration = 315) {
  const a = source.getBoundingClientRect(),
    b = target.getBoundingClientRect();
  const el = document.createElement('i');
  el.className = 'pb-fx pb-' + kind;
  el.style.color = color;
  el.style.left = a.x + a.width / 2 + 'px';
  el.style.top = a.y + a.height / 2 + 'px';
  root.append(el);
  el.animate(
    [
      { transform: 'translate(-50%,-50%) scale(.6)' },
      {
        transform:
          'translate(calc(-50% + ' +
          (b.x + b.width / 2 - a.x - a.width / 2) +
          'px),calc(-50% + ' +
          (b.y + b.height / 2 - a.y - a.height / 2) +
          'px)) scale(1.3)',
      },
    ],
    duration,
  ).onfinish = () => el.remove();
}
function floatingNumber(bar, label, color) {
  const n = document.createElement('strong');
  n.textContent = label;
  n.className = 'pb-number';
  n.style.color = color;
  bar.appendChild(n);
  n.animate([{ opacity: 1 }, { transform: 'translateY(-30px)', opacity: 0 }], 760).onfinish = () =>
    n.remove();
}
export async function animateTurn({
  root,
  previous,
  g,
  tiles,
  hp,
  teams,
  paint,
  sound,
  audio,
  colors,
  queueBonuses,
}) {
  let before = previous;
  let chain = 0;
  const speed = 1.5 * Math.max(0.72, Math.min(1, 10 / g.events.length));
  for (const event of g.events) {
    if (!root.isConnected) return;
    const { type, a, b, cells, id, actor } = event;
    if (before.actor !== undefined && before.actor !== actor) chain = 0;
    const f = g.families[id];
    const stage = event.stage ?? event.players[actor].team.find((m) => m.id === id)?.branch ?? 0;
    const element = f?.branches?.[stage]?.tile ?? f?.tile;
    const beast = (i, side = actor) => teams[side].querySelector('[data-id="' + i + '"]');
    const flash = [
      { filter: 'brightness(1)' },
      { filter: 'brightness(3) drop-shadow(0 0 10px white)' },
      { filter: 'brightness(1)' },
    ];
    if (type === 'swap') {
      sound('card');
      const swaps = [];
      for (const [i, j] of [
        [a, b],
        [b, a],
      ])
        swaps.push(
          tiles[i].animate(
            [
              { transform: 'none' },
              {
                transform:
                  'translate(' +
                  ((j % 7) - (i % 7)) * 100 +
                  '%,' +
                  (Math.floor(j / 7) - Math.floor(i / 7)) * 100 +
                  '%)',
              },
            ],
            { duration: 120 * speed, easing: 'ease-in-out', fill: 'forwards' },
          ),
        );
      await wait(120 * speed);
      for (const animation of swaps) animation.cancel();
    } else if (type === 'clear') {
      if (event.matched) {
        if (chain) await wait(58 * speed);
        chain++;
        const intensity = Math.min(8, chain + Math.floor((cells.length - 3) / 2));
        audio.match(intensity);
        if (chain > 1)
          combo(root, tiles[cells[Math.floor(cells.length / 2)]], chain, chain > 3 ? '#ffe269' : '#e6ffff');
        for (const i of cells)
          tiles[i].firstChild.animate(
            [
              { transform: 'scale(1)' },
              { transform: 'scale(.91)', offset: 0.32 },
              {
                transform: 'scale(1.16)',
                filter: 'brightness(1.6) drop-shadow(0 0 ' + (3 + intensity) + 'px var(--color))',
              },
            ],
            85 * speed,
          );
        await wait(85 * speed);
      }
      const shrink = [];
      for (const i of cells) {
        shrink.push(
          tiles[i].firstChild.animate(
            [
              { transform: event.matched ? 'scale(1.16)' : 'scale(1)', filter: 'brightness(1.7)' },
              { transform: 'scale(0)', opacity: 0 },
            ],
            { duration: 88 * speed, fill: 'forwards', easing: 'ease-in' },
          ),
        );
        if (before.type === 'attack' && g.families[before.id].tile === 3)
          fly(root, beast(before.id), tiles[i], colors[3], 'bolt');
      }
      for (const [i, element] of event.energy) {
        const p = event.players[actor];
        const receiver = p.team.find(
          (m) => (g.families[m.id].branches?.[m.branch]?.tile ?? g.families[m.id].tile) === element,
        );
        if (receiver && p.effects.some((e) => e.type === 'block' && e.target === receiver.id)) continue;
        const target = element === 5 ? hp[actor].lastChild : receiver && beast(receiver.id).lastChild;
        if (target) fly(root, tiles[i], target, colors[element]);
      }
      await wait(88 * speed);
      for (const animation of shrink) animation.cancel();
    } else if (type === 'attack') {
      const transform = [
        'translateY(-14%) rotate(9deg)',
        'scale(1.25) translateY(8%)',
        'rotate(-16deg) translateX(10%)',
        'translateX(-9%) skewX(12deg)',
        'scale(1.15) rotate(6deg)',
      ][element];
      beast(id).animate([{ transform: 'none' }, { transform }, { transform: 'none' }], 210 * speed);
      const skill = f.skills[stage];
      const has = (...types) => skill.some((e) => types.includes(e.type));
      const self = f.path === 'bloom' || has('reflect', 'shield', 'dodge', 'heal', 'regen') ||
        (!event.hasDamage && !event.hasDebuff);
      const target = hp[event.targetIndex],
        source = beast(id),
        color = colors[element];
      const travel = 220 * speed;
      announce(root, f, stage, color, 470 * speed);
      audio.attack(element, stage, f.path);
      await wait(125 * speed);
      const statusTarget = hp[event.statusIndex];
      const separate = event.hasDebuff && (target !== statusTarget || !event.hasDamage);
      const violet = '#d59aff';
      const reverse = f.path === 'siphon';
      if (separate) {
        volley(root, source, statusTarget, f, stage, violet, travel);
        if (reverse) fly(root, statusTarget, source, violet, 'ray', travel);
      }
      if (!separate || self) {
        const fromEnemy = reverse && !separate && event.hasDamage;
        volley(
          root,
          fromEnemy ? target : source,
          fromEnemy ? source : self ? hp[actor] : target,
          f,
          stage,
          color,
          travel,
        );
      }
      if (event.hasDamage) strike(root, source, target, element, color, travel);
      if (self)
        hp[actor].animate(
          [
            {
              boxShadow: '0 0 24px ' + color,
              background: has('heal', 'regen', 'dream') ? '#148553' : '#1c478b',
            },
            { boxShadow: 'none' },
          ],
          420 * speed,
        );
      await wait(travel);
      const strong = !!stage || chain >= 3;
      if (separate) {
        impact(root, statusTarget, element, violet, strong);
        statusTarget.animate(flash, 360 * speed);
      }
      if (event.hasDamage) impact(root, target, element, color, strong);
      if (self) impact(root, hp[actor], element, color, strong);
      audio.impact(strong, stage);
      await wait(125 * speed);
    } else if (type === 'hit') {
      const foe = event.statusIndex;
      for (const [k, m] of event.players[foe].team.entries()) {
        const loss = before.players[foe].team[k].mana - m.mana;
        if (loss > 0) {
          const bar = beast(m.id, foe).lastChild;
          bar.animate(flash, 360 * speed);
          floatingNumber(bar, '−' + loss, '#e3baff');
        }
      }
      for (const action of event.actions) {
        const source = beast(id);
        switch (action.type) {
          case 'steal':
            if (action.mana)
              fly(root, beast(action.target, foe).lastChild, source.lastChild, colors[element], 'ray');
            if (action.berries) fly(root, hp[foe].children[1], hp[actor].children[1], colors[5]);
            break;
          case 'berries':
            fly(root, source, hp[actor].children[1], colors[5]);
            break;
          case 'partner':
            if (action.amount) fly(root, source, beast(action.target).lastChild, colors[element]);
            break;
          case 'tax':
          case 'block':
            for (const target of action.targets ?? [action.target]) {
              const bar = beast(target, foe).lastChild;
              fly(root, source, bar, colors[element]);
              bar.animate(flash, 360 * speed);
            }
            break;
          case 'backlash':
            fly(root, source, hp[actor], colors[4], 'ray');
            break;
          case 'slow':
          case 'curse':
          case 'regen':
          case 'tempo':
          case 'echo':
            fly(root, source, hp[['slow', 'curse'].includes(action.type) ? foe : actor], colors[element]);
        }
      }
    } else if (type === 'end' && event.healing) {
      hp[actor].animate(
        [{ boxShadow: '0 0 22px #56ff92', background: '#0f9055' }, { boxShadow: 'none' }],
        420 * speed,
      );
    } else if (type === 'start' && event.change < 0) {
      const gems = root.querySelector('.pb-gems');
      for (let i = 0; i < -event.change; i++) {
        const lost = gems.firstChild?.cloneNode() ?? document.createElement('i');
        gems.append(lost);
        lost.animate(
          [{ opacity: 1 }, { opacity: 0, transform: 'translateY(25px) rotate(90deg) scale(.3)' }],
          180 * speed,
        );
      }
      await wait(180 * speed);
    } else if (type === 'evolve' || type === 'boost') {
      beast(id).animate(flash, 360 * speed);
      await wait(180 * speed);
      sound('turn');
    }
    paint(event);
    queueBonuses(event);
    event.players.forEach((p, i) => {
      const delta = p.hp - before.players[i].hp;
      if (!delta) return;
      floatingNumber(hp[i].firstChild, (delta > 0 ? '+' : '') + delta, delta > 0 ? '#84ff99' : '#ffb3a5');
    });
    if (type === 'clear') {
      let landing = 0;
      for (const [i, d] of event.drops) {
        const duration = (182 + 11 * d) * speed;
        landing = Math.max(landing, duration);
        tiles[i].animate(
          [
            { transform: 'translateY(-' + 100 * d + '%)', easing: 'cubic-bezier(.36,.02,.78,.45)' },
            { transform: 'translateY(2%) scaleY(.95)', offset: 0.79, easing: 'ease-out' },
            { transform: 'translateY(-4%)', offset: 0.9, easing: 'ease-in' },
            { transform: 'none' },
          ],
          duration,
        );
      }
      await wait(landing);
    }
    if (type === 'convert') for (const i of cells) tiles[i].animate(flash, 260 * speed);
    before = event;
    if (!['swap', 'hit', 'clear', 'attack'].includes(type)) await wait(175 * speed);
  }

  // Flying energy, damage numbers and bar transitions can outlive the event
  // timeline. Ignore infinite idle loops and tolerate cancelled animations.
  const effects = root
    .getAnimations({ subtree: true })
    .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime));
  await Promise.allSettled(effects.map((animation) => animation.finished));
}
