import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { boardFromMoves, currentPlayer, evaluate, isLegalMove, other } from '../lib/game.js';
import { chooseMove } from '../lib/ai.js';
import { useSettings } from '../state/SettingsContext.jsx';
import { useStats } from '../state/StatsContext.jsx';

export const HUMAN = 'X';
export const COMPUTER = 'O';

const freshMatch = () => ({
  moves: [],
  starter: 'X',
  round: 1,
  scores: { X: 0, O: 0, draws: 0 },
  lastScored: null, // which score key changed last (for pop animation)
});

/**
 * All gameplay state + actions for one match.
 * @param {{ mode: 'pvp'|'ai', difficulty: 'easy'|'medium'|'hard', paused?: boolean }} config
 */
export function useGame({ mode, difficulty, paused = false }) {
  const { sound, haptic, motion } = useSettings();
  const { record } = useStats();
  const [state, setState] = useState(freshMatch);
  const stateRef = useRef(state);
  stateRef.current = state;

  const board = useMemo(() => boardFromMoves(state.moves, state.starter), [state.moves, state.starter]);
  const result = useMemo(() => evaluate(board), [board]);
  const turn = currentPlayer(state.moves, state.starter);
  const isAI = mode === 'ai';
  const aiTurn = isAI && result.status === 'playing' && turn === COMPUTER;

  const commit = useCallback(
    (next) => {
      stateRef.current = next;
      setState(next);
    },
    [],
  );

  const play = useCallback(
    (index, { byAI = false } = {}) => {
      const s = stateRef.current;
      const b = boardFromMoves(s.moves, s.starter);
      const player = currentPlayer(s.moves, s.starter);
      if (!isLegalMove(b, index)) return false;
      if (isAI && (player === COMPUTER) !== byAI) return false; // not your turn

      const moves = [...s.moves, index];
      const nextBoard = b.slice();
      nextBoard[index] = player;
      const outcome = evaluate(nextBoard);

      sound(player === 'X' ? 'x' : 'o');
      haptic(10);

      let { scores, lastScored } = s;
      if (outcome.status !== 'playing') {
        const key = outcome.status === 'won' ? outcome.winner : 'draws';
        scores = { ...scores, [key]: scores[key] + 1 };
        lastScored = key;
        record({ mode, difficulty, winner: outcome.winner, moves: moves.length });
        const delay = 260;
        setTimeout(() => {
          if (outcome.status === 'draw') sound('draw');
          else if (isAI && outcome.winner === COMPUTER) sound('lose');
          else sound('win');
          haptic(outcome.status === 'won' ? [30, 50, 80] : [20, 40, 20]);
        }, delay);
      }
      commit({ ...s, moves, scores, lastScored });
      return true;
    },
    [isAI, mode, difficulty, sound, haptic, record, commit],
  );

  // Computer move.
  useEffect(() => {
    if (!aiTurn || paused) return undefined;
    const base = motion ? 420 : 200;
    const timer = setTimeout(() => {
      const s = stateRef.current;
      const b = boardFromMoves(s.moves, s.starter);
      const move = chooseMove(b, COMPUTER, difficulty);
      if (move >= 0) play(move, { byAI: true });
    }, base + Math.random() * 280);
    return () => clearTimeout(timer);
  }, [aiTurn, paused, state.moves, difficulty, motion, play]);

  // Number of human moves on the board (AI mode) decides whether undo is possible.
  const humanMoves = isAI
    ? state.moves.filter((_, i) => currentPlayer(state.moves.slice(0, i), state.starter) === HUMAN).length
    : state.moves.length;
  const canUndo = result.status === 'playing' && humanMoves > 0;

  const undo = useCallback(() => {
    const s = stateRef.current;
    if (!canUndo) return;
    let moves = s.moves.slice(0, -1);
    // In AI mode rewind to the human's previous turn.
    if (isAI && currentPlayer(moves, s.starter) !== HUMAN) moves = moves.slice(0, -1);
    sound('undo');
    haptic(8);
    commit({ ...s, moves });
  }, [canUndo, isAI, sound, haptic, commit]);

  /** Clear the board for the current round (no score change). */
  const restartRound = useCallback(() => {
    const s = stateRef.current;
    sound('click');
    commit({ ...s, moves: [] });
  }, [sound, commit]);

  /** Start the next round of the match; the starting player alternates. */
  const nextRound = useCallback(() => {
    const s = stateRef.current;
    sound('click');
    commit({ ...s, moves: [], starter: other(s.starter), round: s.round + 1, lastScored: null });
  }, [sound, commit]);

  /** Reset the scoreboard and start over. */
  const newMatch = useCallback(() => {
    sound('click');
    commit(freshMatch());
  }, [sound, commit]);

  return {
    board,
    moves: state.moves,
    lastMove: state.moves[state.moves.length - 1] ?? null,
    starter: state.starter,
    round: state.round,
    scores: state.scores,
    lastScored: state.lastScored,
    turn,
    result,
    aiTurn,
    canUndo,
    play,
    undo,
    restartRound,
    nextRound,
    newMatch,
  };
}
