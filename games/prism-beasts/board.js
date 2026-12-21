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
// Keep maximal runs separate for bonuses. Their union determines collection.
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
function swap(board, a, b) {
  if (![a, b].every((i) => Number.isInteger(i) && i >= 0 && i < N)) return;
  if (Math.abs((a % W) - (b % W)) + Math.abs(Math.floor(a / W) - Math.floor(b / W)) !== 1) return;
  const next = board.slice();
  next[a] = board[b];
  next[b] = board[a];
  if (matches(next).length) return next;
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
function playable(previous) {
  for (let attempt = 0; ; attempt++) {
    const board =
      previous && attempt < 100 ? shuffle(previous.slice()) : Array.from({ length: N }, () => random(6));
    if (!matches(board).length && moves(board).length) return board;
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
module.exports = { matches, moves, playable, swap, refill, shuffle, random, W, H };
