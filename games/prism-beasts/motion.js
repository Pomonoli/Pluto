const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function fly(root, source, target, color, kind = 'spark') {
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
    315,
  ).onfinish = () => el.remove();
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
  colors,
  queueBonuses,
}) {
  let before = previous;
  const speed = 1.5 * Math.min(1, 10 / g.events.length);
  for (const event of g.events) {
    if (!root.isConnected) return;
    const { type, a, b, cells, id, actor } = event;
    const beast = (i) => teams[actor].querySelector('[data-id="' + i + '"]');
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
      sound('score');
      for (const i of cells) {
        tiles[i].firstChild.animate(
          [{ transform: 'scale(1)' }, { filter: 'brightness(2)' }, { transform: 'scale(0)' }],
          135 * speed,
        );
        if (before.type === 'attack' && before.id === 3) fly(root, beast(3), tiles[i], colors[3], 'bolt');
      }
      for (const [i, element] of event.energy) {
        const target = element === 5 ? hp[actor].lastChild : beast(element)?.lastChild;
        if (target) fly(root, tiles[i], target, colors[element]);
      }
      await wait(135 * speed);
    } else if (type === 'attack') {
      const transform = [
        'translateY(-14%) rotate(9deg)',
        'scale(1.25) translateY(8%)',
        'rotate(-16deg) translateX(10%)',
        'translateX(-9%) skewX(12deg)',
        'scale(1.15) rotate(6deg)',
      ][id];
      beast(id).animate([{ transform: 'none' }, { transform }, { transform: 'none' }], 210 * speed);
      await wait(85 * speed);
      fly(root, beast(id), hp[1 - actor], colors[id], ['fire', 'quake', 'wave', 'bolt', 'ray'][id]);
      if (id === 4)
        for (const m of teams[1 - actor].children) fly(root, m.lastChild, beast(id), colors[id], 'ray');
      if (id === 1)
        hp[actor].animate(
          [{ boxShadow: '0 0 24px #56ff92', background: '#0f9055' }, { boxShadow: 'none' }],
          420 * speed,
        );
      sound('score');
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
      const n = document.createElement('strong');
      n.textContent = (delta > 0 ? '+' : '') + delta;
      n.className = 'pb-number';
      n.style.color = delta > 0 ? '#84ff99' : '#ffb3a5';
      hp[i].firstChild.appendChild(n);
      n.animate([{ opacity: 1 }, { transform: 'translateY(-30px)', opacity: 0 }], 1200).onfinish = () =>
        n.remove();
    });
    if (type === 'clear')
      for (const [i, d] of event.drops)
        tiles[i].animate([{ transform: 'translateY(-' + 100 * d + '%)' }, { transform: 'none' }], {
          duration: 160 * speed,
          easing: 'ease-out',
        });
    if (type === 'convert') for (const i of cells) tiles[i].animate(flash, 260 * speed);
    before = event;
    if (type !== 'swap' && type !== 'hit') await wait(175 * speed);
  }

  // Flying energy, damage numbers and bar transitions can outlive the event
  // timeline. Ignore infinite idle loops and tolerate cancelled animations.
  const effects = root
    .getAnimations({ subtree: true })
    .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime));
  await Promise.allSettled(effects.map((animation) => animation.finished));
}
