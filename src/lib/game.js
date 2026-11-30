/**
 * Pure game logic — no React, no DOM. Everything here is unit-tested.
 */

export const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export const other = (player) => (player === 'X' ? 'O' : 'X');

/** Build a board array from an ordered list of cell indices. */
export function boardFromMoves(moves, starter = 'X') {
  const board = Array(9).fill(null);
  let player = starter;
  for (const index of moves) {
    board[index] = player;
    player = other(player);
  }
  return board;
}

/** Returns { winner, line } or null. */
export function findWinner(board) {
  for (const line of LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  return null;
}

export const emptyCells = (board) =>
  board.reduce((acc, cell, i) => (cell ? acc : (acc.push(i), acc)), []);

/**
 * Evaluate the round state.
 * status: 'playing' | 'won' | 'draw'
 */
export function evaluate(board) {
  const win = findWinner(board);
  if (win) return { status: 'won', winner: win.winner, line: win.line };
  if (board.every(Boolean)) return { status: 'draw', winner: null, line: null };
  return { status: 'playing', winner: null, line: null };
}

/** Whose turn is it, given the moves made and who started. */
export const currentPlayer = (moves, starter = 'X') =>
  moves.length % 2 === 0 ? starter : other(starter);

/** Whether a move at `index` is legal. */
export function isLegalMove(board, index) {
  return (
    Number.isInteger(index) &&
    index >= 0 &&
    index < 9 &&
    board[index] == null &&
    evaluate(board).status === 'playing'
  );
}
