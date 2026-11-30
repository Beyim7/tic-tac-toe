import { describe, it, expect } from 'vitest';
import {
  LINES,
  boardFromMoves,
  findWinner,
  evaluate,
  currentPlayer,
  isLegalMove,
  emptyCells,
  other,
} from './game.js';
import { chooseMove, easyMove, mediumMove, hardMove } from './ai.js';
import { computeStats, emptyStats, recordResult } from './stats.js';

describe('win detection', () => {
  it('detects every one of the 8 winning lines for both players', () => {
    for (const player of ['X', 'O']) {
      for (const line of LINES) {
        const board = Array(9).fill(null);
        line.forEach((i) => (board[i] = player));
        const result = evaluate(board);
        expect(result.status).toBe('won');
        expect(result.winner).toBe(player);
        expect(result.line).toEqual(line);
      }
    }
  });

  it('detects wins built from real move sequences', () => {
    // X: 0, 1, 2 (top row) — O: 3, 4
    expect(findWinner(boardFromMoves([0, 3, 1, 4, 2]))).toEqual({ winner: 'X', line: [0, 1, 2] });
    // O starter wins on anti-diagonal
    const b = boardFromMoves([2, 0, 4, 1, 6], 'O');
    expect(evaluate(b)).toMatchObject({ status: 'won', winner: 'O', line: [2, 4, 6] });
  });

  it('detects a win on the final (9th) move rather than a draw', () => {
    // X O X / O X O / O X X — X's 5th mark (cell 8) fills the board and wins.
    const board = ['X', 'O', 'X', 'O', 'X', 'O', 'O', 'X', 'X'];
    expect(evaluate(board)).toMatchObject({ status: 'won', winner: 'X', line: [0, 4, 8] });
  });

  it('detects draws', () => {
    const board = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'];
    expect(evaluate(board)).toEqual({ status: 'draw', winner: null, line: null });
  });

  it('reports playing for empty and partial boards', () => {
    expect(evaluate(Array(9).fill(null)).status).toBe('playing');
    expect(evaluate(boardFromMoves([4, 0])).status).toBe('playing');
  });
});

describe('turn & legality helpers', () => {
  it('alternates turns from the starter', () => {
    expect(currentPlayer([], 'X')).toBe('X');
    expect(currentPlayer([1], 'X')).toBe('O');
    expect(currentPlayer([], 'O')).toBe('O');
    expect(currentPlayer([1, 2], 'O')).toBe('O');
    expect(other('X')).toBe('O');
  });

  it('rejects illegal moves', () => {
    const board = boardFromMoves([4]);
    expect(isLegalMove(board, 4)).toBe(false);
    expect(isLegalMove(board, -1)).toBe(false);
    expect(isLegalMove(board, 9)).toBe(false);
    expect(isLegalMove(board, 1.5)).toBe(false);
    expect(isLegalMove(board, 0)).toBe(true);
    const won = boardFromMoves([0, 3, 1, 4, 2]);
    expect(isLegalMove(won, 8)).toBe(false);
  });
});

/** Play out every possible opponent line against the AI. */
function exploreAgainst(difficulty, aiPlayer, starter, onTerminal) {
  const walk = (moves) => {
    const board = boardFromMoves(moves, starter);
    const result = evaluate(board);
    if (result.status !== 'playing') return onTerminal(result, moves);
    const toMove = currentPlayer(moves, starter);
    if (toMove === aiPlayer) {
      // Exercise every optimal choice the AI could make (random tie breaks).
      const seen = new Set();
      for (let seed = 0; seed < 8; seed++) {
        const rng = () => (seed + 0.5) / 8;
        seen.add(chooseMove(board, aiPlayer, difficulty, rng));
      }
      for (const m of seen) {
        expect(board[m]).toBeNull();
        walk([...moves, m]);
      }
    } else {
      for (const m of emptyCells(board)) walk([...moves, m]);
    }
  };
  walk([]);
}

describe('AI', () => {
  it('Hard AI is unbeatable — it never loses from any opponent line (as O or X, either starter)', () => {
    let games = 0;
    for (const aiPlayer of ['X', 'O']) {
      for (const starter of ['X', 'O']) {
        exploreAgainst('hard', aiPlayer, starter, (result) => {
          games++;
          if (result.status === 'won') expect(result.winner).toBe(aiPlayer);
        });
      }
    }
    expect(games).toBeGreaterThan(100);
  });

  it('Hard AI takes an immediate win and blocks an immediate loss', () => {
    // O to move, O can win at 8 (2-5-8)
    const board = ['X', 'X', 'O', null, 'X', 'O', null, null, null];
    expect(hardMove(board, 'O')).toBe(8);
    // O must block X at 2
    const block = ['X', 'X', null, null, 'O', null, null, null, null];
    expect(hardMove(block, 'O')).toBe(2);
  });

  it('Medium AI wins when it can and blocks when it must', () => {
    const win = ['O', 'O', null, 'X', 'X', null, null, null, null];
    expect(mediumMove(win, 'O', () => 0.99)).toBe(2);
    const quiet = ['X', null, null, null, 'X', null, null, null, 'O'];
    const threat = ['X', 'X', null, null, 'O', null, null, null, null];
    expect(mediumMove(threat, 'O', () => 0.99)).toBe(2);
    expect(quiet[mediumMove(quiet, 'O', () => 0.99)]).toBeNull();
  });

  it('Medium AI is beatable (fork lines exist)', () => {
    let losses = 0;
    exploreAgainst('medium', 'O', 'X', (result) => {
      if (result.status === 'won' && result.winner === 'X') losses++;
    });
    expect(losses).toBeGreaterThan(0);
  });

  it('Easy AI always returns a legal random move', () => {
    const board = boardFromMoves([0, 4, 8]);
    for (let i = 0; i < 50; i++) {
      const m = easyMove(board, 'O');
      expect(board[m]).toBeNull();
    }
  });

  it('chooseMove returns -1 on finished boards', () => {
    expect(chooseMove(boardFromMoves([0, 3, 1, 4, 2]), 'O', 'hard')).toBe(-1);
  });
});

describe('stats', () => {
  it('records results and computes derived values', () => {
    let s = emptyStats();
    s = recordResult(s, { mode: 'pvp', winner: 'X', moves: 5 });
    s = recordResult(s, { mode: 'pvp', winner: 'O', moves: 6 });
    s = recordResult(s, { mode: 'ai', difficulty: 'hard', winner: 'O', moves: 7 });
    s = recordResult(s, { mode: 'ai', difficulty: 'easy', winner: 'X', moves: 5 });
    s = recordResult(s, { mode: 'ai', difficulty: 'medium', winner: null, moves: 9 });
    const c = computeStats(s);
    expect(c.total).toBe(5);
    expect(c.xWins).toBe(2);
    expect(c.oWins).toBe(1);
    expect(c.computerWins).toBe(1);
    expect(c.draws).toBe(1);
    expect(c.aiGames).toBe(3);
    expect(c.winRate).toBe(33);
    expect(s.history).toHaveLength(5);
    expect(s.history[0].winner).toBe(null); // newest first
  });

  it('caps history length', () => {
    let s = emptyStats();
    for (let i = 0; i < 80; i++) s = recordResult(s, { mode: 'pvp', winner: 'X', moves: 5 });
    expect(s.history.length).toBe(50);
    expect(computeStats(s).total).toBe(80);
  });

  it('survives corrupt stored data', () => {
    const c = computeStats({ totals: 'nope', history: null });
    expect(c.total).toBe(0);
    expect(c.winRate).toBe(0);
  });
});
