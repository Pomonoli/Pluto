const { createGame, handleAction, tick } = require('../games/prism-beasts/server');
const { arenas } = require('../games/prism-beasts/catalog');

// Start existing gameplay scenarios after a unanimous ballot.
module.exports = function draftGame(players, { arena, ...options } = {}) {
  const g = createGame(players, options);
  if (!arena) return g;
  const id = arenas.findIndex((a) => a.name === arena);
  if (id < 0) throw Error('Onbekende arena ' + arena);
  for (const [i, p] of players.entries()) if (p.isNpc) g.votes[i] = id;
  for (const p of players) if (!p.isNpc) handleAction(g, p.id, 'vote', { arena: id });
  if (g.voteUntil) tick(g);
  tick(g, g.revealUntil);
  return g;
};
