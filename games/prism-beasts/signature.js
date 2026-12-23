// One short choreography per motif. Each family supplies its own emblem and
// element; trajectories converge exactly at the impact cue.
const paths = {
  spiral: (t, k) => [Math.cos(t * 10 + k) * 44, Math.sin(t * 10 + k) * 24],
  orbit: (t, k) => [Math.cos(t * 5 + k) * 58, Math.sin(t * 5 + k) * 45],
  wave: (t, k) => [Math.sin(t * 8 + k) * 42, Math.cos(k) * 16],
  fork: (t, k) => [Math.cos(k) * 72, Math.sin(k) * 24],
  leap: (t, k) => [Math.cos(k) * 17, -85],
  column: (t, k) => [Math.cos(k) * 18, -58 * Math.abs(Math.sin(k))],
  bloom: (t, k) => [Math.cos(k) * 58, -45 + Math.sin(k) * 48],
  guard: (t, k) => [Math.cos(k) * 65, Math.sin(k) * 38],
  siphon: (t, k) => [Math.sin(t * 5 + k) * 25, Math.cos(k) * 35],
  pinch: (t, k) => [Math.cos(k) >= 0 ? 64 : -64, Math.sin(k) * 15],
};
export function announce(root, f, stage, color, ms) {
  const banner = document.createElement('div');
  banner.className = 'pb-intro pb-cast';
  banner.style.setProperty('--aura', color);
  banner.textContent = f.attack + (stage ? '+' : '');
  banner.setAttribute('role', 'status');
  root.querySelector('.pb-shell').append(banner);
  banner.animate(
    [
      { opacity: 0, transform: 'scale(.64) translateY(12px)' },
      { opacity: 1, transform: 'scale(1.09)', offset: 0.19 },
      { transform: 'scale(1)', offset: 0.34 },
      { opacity: 1, transform: 'scale(1)', offset: 0.78 },
      { opacity: 0, transform: 'scale(1.12) translateY(-10px)' },
    ],
    { duration: ms, easing: 'ease-out' },
  ).onfinish = () => banner.remove();
}
export function volley(root, from, to, f, stage, color, ms) {
  const a = from.getBoundingClientRect(),
    b = to.getBoundingClientRect();
  const count = (stage ? 6 : 3) + (f.path === 'pinch' ? 1 : 0);
  const dx = b.x + b.width / 2 - a.x - a.width / 2,
    dy = b.y + b.height / 2 - a.y - a.height / 2;
  for (let j = 0; j < count; j++) {
    const rune = document.createElement('span');
    rune.className = 'pb-rune';
    rune.textContent = f.glyph;
    rune.setAttribute('aria-hidden', 'true');
    Object.assign(rune.style, {
      left: a.x + a.width / 2 + 'px',
      top: a.y + a.height / 2 + 'px',
      color: j % 2 && stage ? '#fff' : color,
      fontSize: (stage ? 24 : 18) + 'px',
    });
    root.append(rune);
    const frames = Array.from({ length: 11 }, (_, i) => {
      const t = i / 10,
        k = (2 * Math.PI * j) / count;
      const [x, y] = paths[f.path](t, k);
      const spread = Math.sin(t * Math.PI) * (stage ? 1.16 : 0.83);
      return {
        transform:
          'translate(-50%,-50%) translate(' +
          (dx * t + x * spread) +
          'px,' +
          (dy * t + y * spread) +
          'px) rotate(' +
          (f.path === 'spiral' ? t * 360 : 20 * Math.sin(k + t * 6)) +
          'deg) scale(' +
          (0.55 + spread) +
          ')',
        opacity: i === 10 ? 0 : 1,
      };
    });
    rune.animate(frames, ms).onfinish = () => rune.remove();
  }
}
