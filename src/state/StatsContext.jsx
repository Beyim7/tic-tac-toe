import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { load, save } from '../lib/storage.js';
import { computeStats, emptyStats, recordResult, sanitizeStats } from '../lib/stats.js';

const StatsContext = createContext(null);

export function StatsProvider({ children }) {
  const [stats, setStats] = useState(() => sanitizeStats(load('stats', null)));

  useEffect(() => {
    save('stats', stats);
  }, [stats]);

  // Keep multiple open tabs in sync.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'ttt:v1:stats') setStats(sanitizeStats(load('stats', null)));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const record = useCallback((result) => setStats((s) => recordResult(s, result)), []);
  const reset = useCallback(() => setStats(emptyStats()), []);
  const summary = useMemo(() => computeStats(stats), [stats]);

  const value = useMemo(
    () => ({ history: stats.history, summary, record, reset }),
    [stats.history, summary, record, reset],
  );
  return <StatsContext.Provider value={value}>{children}</StatsContext.Provider>;
}

export function useStats() {
  const ctx = useContext(StatsContext);
  if (!ctx) throw new Error('useStats must be used inside <StatsProvider>');
  return ctx;
}
