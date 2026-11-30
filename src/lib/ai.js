import { LINES, emptyCells, evaluate, other } from './game.js';

const pick = (list, rng) => list[Math.floor(rng() * list.length)];

/** Find a cell that completes a line for `player`, or -1. */
function findLineCompletion(board, player) {
  for (const [a, b, c] of LINES) {
    const cells = [board[a], board[b], board[c]];
    const mine = cells.filter((v) => v === player).length;
    const empty = cells.filter((v) => v == null).length;
    if (mine === 2 && empty === 1) {
      return [a, b, c][cells.indexOf(null)];
    }
  }
  return -1;
}

/** Easy: completely random legal move. */
export function easyMove(board, _player, rng = Math.random) {
  return pick(emptyCells(board), rng);
}

/**
 * Medium: basic strategy — win if possible, block if necessary, then
 * prefer centre, corners and finally edges. It does not look ahead for
 * forks, so it can be beaten with a little planning.
 */
export function mediumMove(board, player, rng = Math.random) {
  const win = findLineCompletion(board, player);
  if (win !== -1) return win;
  const block = findLineCompletion(board, other(player));
  if (block !== -1) return block;
  // A touch of unpredictability so it doesn't feel robotic.
  if (rng() < 0.15) return easyMove(board, player, rng);
  if (board[4] == null) return 4;
  const corners = [0, 2, 6, 8].filter((i) => board[i] == null);
  if (corners.length) return pick(corners, rng);
  return pick(emptyCells(board), rng);
}

// ---------------------------------------------------------------------------
// Hard: perfect play via memoised minimax. The full tic-tac-toe state space
// is tiny (< 6k positions) so an exhaustive, cached search is instant.
// Scores decay by one per ply so the AI prefers faster wins and slower
// losses. Ties between equally optimal moves are broken randomly so games
// stay varied.
// ---------------------------------------------------------------------------

const memo = new Map();
const decay = (s) => (s > 0 ? s - 1 : s < 0 ? s + 1 : 0);

/** Value of `board` from `aiPlayer`'s perspective with `toMove` to play. */
function minimax(board, toMove, aiPlayer) {
  const key = board.map((c) => c || '-').join('') + toMove + aiPlayer;
  const cached = memo.get(key);
  if (cached !== undefined) return cached;

  const result = evaluate(board);
  let score;
  if (result.status === 'won') {
    score = result.winner === aiPlayer ? 10 : -10;
  } else if (result.status === 'draw') {
    score = 0;
  } else {
    const maximizing = toMove === aiPlayer;
    score = maximizing ? -Infinity : Infinity;
    for (const i of emptyCells(board)) {
      board[i] = toMove;
      const s = decay(minimax(board, other(toMove), aiPlayer));
      board[i] = null;
      score = maximizing ? Math.max(score, s) : Math.min(score, s);
    }
  }
  memo.set(key, score);
  return score;
}

/** Exact minimax value of each empty cell for `player`. */
export function scoreMoves(board, player) {
  const work = board.slice();
  return emptyCells(work).map((i) => {
    work[i] = player;
    const score = minimax(work, other(player), player);
    work[i] = null;
    return { index: i, score };
  });
}

export function hardMove(board, player, rng = Math.random) {
  const scored = scoreMoves(board, player);
  const best = Math.max(...scored.map((s) => s.score));
  return pick(
    scored.filter((s) => s.score === best).map((s) => s.index),
    rng,
  );
}

export const DIFFICULTIES = ['easy', 'medium', 'hard'];

export function chooseMove(board, player, difficulty = 'hard', rng = Math.random) {
  if (evaluate(board).status !== 'playing') return -1;
  switch (difficulty) {
    case 'easy':
      return easyMove(board, player, rng);
    case 'medium':
      return mediumMove(board, player, rng);
    default:
      return hardMove(board, player, rng);
  }
}
