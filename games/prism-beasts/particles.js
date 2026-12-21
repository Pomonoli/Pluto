// Fixed coordinates keep particles out of the board's clipping region.
// Only transforms and opacity change after the initial layout read.
function center(node) {
  const r = node.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
}
function particle(root, x, y, color, kind, frames, ms, delay = 0) {
  const p = document.createElement('i');
  p.className = 'pb-fx pb-' + kind;
  Object.assign(p.style, { left: x + 'px', top: y + 'px', color });
  root.append(p);
  p.animate(frames, { duration: ms, delay, fill: 'both' }).onfinish = () => p.remove();
}
export function strike(root, source, target, element, color, ms) {
  const [x, y] = center(source),
    [tx, ty] = center(target);
  const dx = tx - x,
    dy = ty - y;
  const trail = ['ember', 'leaf', 'drop', 'arc', 'star'][element];
  const angle = Math.atan2(dy, dx);
  if (element === 3) {
    // A jagged flash travels from the monster to the health bar.
    const length = Math.hypot(dx, dy);
    const bolt = document.createElement('i');
    bolt.className = 'pb-lightning';
    Object.assign(bolt.style, { left: x + 'px', top: y + 'px', width: length + 'px', rotate: angle + 'rad' });
    root.append(bolt);
    bolt.animate(
      [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)', offset: 0.75 }, { opacity: 0 }],
      ms + 65,
    ).onfinish = () => bolt.remove();
  }
  for (let i = 0; i < 8; i++) {
    const t = i / 8,
      side = i % 2 ? 1 : -1;
    const drift = [12, 24, 17, 13, 22][element] * side;
    const start = 'translate(-50%,-50%) rotate(' + angle + 'rad)';
    particle(
      root,
      x + dx * t,
      y + dy * t,
      color,
      trail,
      [
        { transform: start + ' scale(.4)', opacity: 0 },
        { transform: start + ' scale(1.2)', opacity: 1, offset: 0.24 },
        {
          transform:
            'translate(' + drift + 'px,' + (element === 0 ? -25 : 18) + 'px) rotate(140deg) scale(.15)',
          opacity: 0,
        },
      ],
      230,
      t * ms,
    );
  }
}
export function impact(root, target, element, color, strong) {
  const [x, y] = center(target);
  const count = strong ? 12 : 7;
  const kind = ['ember', 'leaf', 'drop', 'arc', 'star'][element];
  particle(
    root,
    x,
    y,
    color,
    'ring',
    [
      { transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 },
      { transform: 'translate(-50%,-50%) scale(' + (strong ? 3 : 2) + ')', opacity: 0 },
    ],
    320,
  );
  for (let i = 0; i < count; i++) {
    const a = (2 * Math.PI * i) / count;
    const r = (strong ? 54 : 36) * (1 + 0.2 * Math.sin(i * 4));
    const dx = Math.cos(a) * r,
      dy = Math.sin(a) * r * 0.68;
    const fall = element === 2 ? 26 : element === 0 ? -24 : 8;
    particle(
      root,
      x,
      y,
      color,
      kind,
      [
        { transform: 'scale(.4)', opacity: 1 },
        {
          transform: 'translate(' + dx * 0.75 + 'px,' + dy * 0.75 + 'px) rotate(' + a + 'rad)',
          offset: 0.45,
        },
        {
          transform: 'translate(' + dx + 'px,' + (dy + fall) + 'px) scale(.3) rotate(' + (a + 1) + 'rad)',
          opacity: 0,
        },
      ],
      300 + (i % 3) * 50,
    );
  }
  target.animate(
    [
      { transform: 'none' },
      { transform: 'translateX(-4px) scale(.97)', filter: 'brightness(1.65)' },
      { transform: 'translateX(2px)' },
      { transform: 'none' },
    ],
    210,
  );
  if (strong)
    root.querySelector('.pb-shell').animate(
      ['0 0', '2px -2px', '-2px 1px', '1px 0', '0 0'].map((translate) => ({ translate })),
      165,
    );
}
export function combo(root, tile, level, color) {
  const [x, y] = center(tile);
  const label = document.createElement('strong');
  label.className = 'pb-combo';
  label.textContent = '×' + level;
  Object.assign(label.style, { left: x + 'px', top: y + 'px', color });
  root.append(label);
  label.animate(
    [
      { transform: 'translate(-50%,-40%) scale(.55)', opacity: 0 },
      {
        transform: 'translate(-50%,-80%) scale(' + Math.min(1.44, 0.95 + level * 0.08) + ')',
        opacity: 1,
        offset: 0.25,
      },
      { opacity: 1, offset: 0.6 },
      { transform: 'translate(-50%,-135%)', opacity: 0 },
    ],
    470,
  ).onfinish = () => label.remove();
}
