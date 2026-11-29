/**
 * Statistics model. Totals are tracked independently of the (capped)
 * history so lifetime numbers stay accurate.
 */

export const HISTORY_LIMIT = 50;

const ZERO_TOTALS = {
  pvpX: 0, // Player X wins in PvP
  pvpO: 0, // Player O wins in PvP
  pvpDraws: 0,
  aiPlayer: 0, // human (X) wins vs computer
  aiComputer: 0, // computer wins
  aiDraws: 0,
};

export const emptyStats = () => ({ totals: { ...ZERO_TOTALS }, history: [] });

const num = (v) => (Number.isFinite(v) && v >= 0 ? v : 0);

/** Normalise anything loaded from storage into a valid stats object. */
export function sanitizeStats(raw) {
  const totals = { ...ZERO_TOTALS };
  if (raw && typeof raw.totals === 'object' && raw.totals) {
    for (const k of Object.keys(ZERO_TOTALS)) totals[k] = num(raw.totals[k]);
  }
  const history = Array.isArray(raw?.history)
    ? raw.history
        .filter((h) => h && typeof h === 'object' && (h.mode === 'pvp' || h.mode === 'ai'))
        .slice(0, HISTORY_LIMIT)
    : [];
  return { totals, history };
}

/**
 * @param stats  current stats
 * @param result { mode: 'pvp'|'ai', difficulty?, winner: 'X'|'O'|null, moves }
 *               In AI mode the human is always X and the computer O.
 */
export function recordResult(stats, result) {
  const s = sanitizeStats(stats);
  const t = { ...s.totals };
  const { mode, winner } = result;
  if (mode === 'pvp') {
    if (winner === 'X') t.pvpX++;
    else if (winner === 'O') t.pvpO++;
    else t.pvpDraws++;
  } else {
    if (winner === 'X') t.aiPlayer++;
    else if (winner === 'O') t.aiComputer++;
    else t.aiDraws++;
  }
  const entry = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    date: Date.now(),
    mode,
    difficulty: mode === 'ai' ? result.difficulty || 'hard' : null,
    winner: winner || null,
    moves: num(result.moves),
  };
  return { totals: t, history: [entry, ...s.history].slice(0, HISTORY_LIMIT) };
}

export function computeStats(stats) {
  const { totals: t } = sanitizeStats(stats);
  const pvpGames = t.pvpX + t.pvpO + t.pvpDraws;
  const aiGames = t.aiPlayer + t.aiComputer + t.aiDraws;
  const total = pvpGames + aiGames;
  return {
    total,
    pvpGames,
    aiGames,
    // "Player X" is the human in AI games too, so both count as X wins.
    xWins: t.pvpX + t.aiPlayer,
    oWins: t.pvpO,
    playerWins: t.aiPlayer,
    computerWins: t.aiComputer,
    draws: t.pvpDraws + t.aiDraws,
    winRate: aiGames ? Math.round((t.aiPlayer / aiGames) * 100) : 0,
    xRate: total ? Math.round(((t.pvpX + t.aiPlayer) / total) * 100) : 0,
  };
}
