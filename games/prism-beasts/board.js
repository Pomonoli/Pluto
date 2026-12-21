const W = 7,
  H = 5,
  N = W * H;
const random = (n) => Math.floor(Math.random() * n);
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
// Keep maximal runs separate for arena effects.
function matches(board) {
  const runs = [];
  function scan(start, step, length) {
    for (let element = 0; element < 6; element++) {
      let cells = [];
      for (let i = 0; i <= length; i++) {
        const cell = start + i * step;
        if (i < length && (board[cell] === element || (element < 5 && board[cell] === 6))) {
          cells.push(cell);
        } else {
          if (cells.length >= 3 && cells.some((j) => board[j] === element)) runs.push({ element, cells });
          cells = [];
        }
      }
    }
  }
  for (let i = 0; i < H; i++) scan(i * W, 1, W);
  for (let i = 0; i < W; i++) scan(i, W, H);
  return runs;
}
// Merge only intersecting runs of the same type. A later column can
// connect several previously separate rows, so merge every overlap.
function countBonuses(runs) {
  const groups = [];
  for (const { element, cells } of runs) {
    const unique = new Set(cells);
    for (let i = groups.length - 1; i >= 0; i--) {
      const group = groups[i];
      if (group.element !== element || !cells.some((cell) => group.cells.has(cell))) continue;
      for (const cell of group.cells) unique.add(cell);
      groups.splice(i, 1);
    }
    groups.push({ element, cells: unique });
  }
  // Two perpendicular triples share one cell, giving at least five unique tiles.
  return groups.filter((group) => group.cells.size >= 4).length;
}
function swap(board, a, b) {
  if (![a, b].every((i) => Number.isInteger(i) && i >= 0 && i < N)) return;
  if (Math.abs((a % W) - (b % W)) + Math.abs(Math.floor(a / W) - Math.floor(b / W)) !== 1) return;
  const next = board.slice();
  next[a] = board[b];
  next[b] = board[a];
  return next;
}
function moves(board) {
  const result = [];
  for (let a = 0; a < N; a++)
    for (const b of [a + 1, a + W]) {
      const next = swap(board, a, b);
      if (next) result.push({ a, b, runs: matches(next) });
    }
  return result;
}
function playable() {
  for (;;) {
    const board = Array.from({ length: N }, () => random(6));
    if (!matches(board).length) return board;
  }
}
function refill(board, removed) {
  const drops = [];
  for (let x = 0; x < W; x++) {
    let dest = N - W + x;
    for (let src = dest; src >= 0; src -= W) {
      if (removed.has(src)) continue;
      if (dest !== src) {
        board[dest] = board[src];
        drops.push([dest, (dest - src) / W]);
      }
      dest -= W;
    }
    const distance = Math.floor(dest / W) + 1;
    for (; dest >= 0; dest -= W) {
      board[dest] = random(6);
      drops.push([dest, distance]);
    }
  }
  return drops;
}
module.exports = { matches, countBonuses, moves, playable, swap, refill, shuffle, random, W, H };
