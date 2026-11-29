import { useState } from 'react';
import { ChartColumn, Trash2, History, Users, Cpu, Trophy, Handshake, Gamepad2 } from 'lucide-react';
import Modal from './Modal.jsx';
import Button from './Button.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import Mark from './Mark.jsx';
import { useStats } from '../state/StatsContext.jsx';

const DIFF_LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

function timeAgo(ts) {
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 45) return 'Just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function outcomeText(entry) {
  if (!entry.winner) return 'Draw';
  if (entry.mode === 'ai') return entry.winner === 'X' ? 'You won' : 'Computer won';
  return `Player ${entry.winner} won`;
}

export function WinRateRing({ value, size = 92, label = 'Win rate vs AI' }) {
  const r = 40;
  const c = 2 * Math.PI * r;
  return (
    <div className="ring" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${value}%`}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--x)" />
            <stop offset="100%" stopColor="var(--o)" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r={r} className="ring-track" />
        {value > 0 && (
        <circle
          cx="50"
          cy="50"
          r={r}
          className="ring-value"
          stroke="url(#ring-grad)"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
        />
        )}
      </svg>
      <span className="ring-label" aria-hidden="true">
        {value}
        <small>%</small>
      </span>
    </div>
  );
}

export default function StatsModal({ open, onClose }) {
  const { summary: s, history, reset } = useStats();
  const [confirming, setConfirming] = useState(false);

  const tiles = [
    { key: 'total', label: 'Total games', value: s.total, icon: Gamepad2, tone: 'neutral' },
    { key: 'x', label: 'Player X wins', value: s.xWins, mark: 'X', tone: 'x' },
    { key: 'o', label: 'Player O wins', value: s.oWins, mark: 'O', tone: 'o' },
    { key: 'cpu', label: 'Computer wins', value: s.computerWins, icon: Cpu, tone: 'cpu' },
    { key: 'draws', label: 'Draws', value: s.draws, icon: Handshake, tone: 'neutral' },
    { key: 'you', label: 'Your wins vs AI', value: s.playerWins, icon: Trophy, tone: 'accent' },
  ];

  return (
    <>
      <Modal
        open={open && !confirming}
        onClose={onClose}
        title="Statistics"
        icon={ChartColumn}
        size="lg"
        className="stats-modal"
        footer={
          <Button variant="danger" size="sm" icon={Trash2} disabled={s.total === 0} onClick={() => setConfirming(true)}>
            Reset statistics
          </Button>
        }
      >
        <div className="stats-hero">
          <WinRateRing value={s.winRate} />
          <div className="stats-hero-text">
            <span className="eyebrow">Win rate vs computer</span>
            <strong className="stats-hero-value">
              {s.playerWins} <span>of</span> {s.aiGames}
            </strong>
            <span className="muted">
              {s.aiGames ? 'games won against the AI' : 'Play the computer to start your record'}
            </span>
          </div>
        </div>

        <ul className="stat-tiles">
          {tiles.map((t) => (
            <li key={t.key} className={`stat-tile tone-${t.tone}`}>
              <span className="stat-tile-icon" aria-hidden="true">
                {t.mark ? <Mark player={t.mark} animate={false} /> : <t.icon strokeWidth={2.1} />}
              </span>
              <span className="stat-tile-value">{t.value}</span>
              <span className="stat-tile-label">{t.label}</span>
            </li>
          ))}
        </ul>

        <section className="history" aria-labelledby="history-title">
          <h3 id="history-title" className="section-title">
            <History aria-hidden="true" strokeWidth={2.1} /> Match history
            {history.length > 0 && <span className="count-pill">{history.length}</span>}
          </h3>
          {history.length === 0 ? (
            <div className="empty-state">
              <div className="empty-marks" aria-hidden="true">
                <Mark player="X" animate={false} />
                <Mark player="O" animate={false} />
              </div>
              <p>No games yet. Your recent matches will appear here.</p>
            </div>
          ) : (
            <ol className="history-list">
              {history.map((h) => (
                <li key={h.id} className={`history-item ${h.winner ? `won-${h.winner.toLowerCase()}` : 'is-draw'}`}>
                  <span className="history-badge" aria-hidden="true">
                    {h.winner ? <Mark player={h.winner} animate={false} /> : <Handshake strokeWidth={2.1} />}
                  </span>
                  <span className="history-main">
                    <span className="history-outcome">{outcomeText(h)}</span>
                    <span className="history-sub">
                      {h.mode === 'ai' ? (
                        <>
                          <Cpu aria-hidden="true" strokeWidth={2.1} /> vs AI · {DIFF_LABEL[h.difficulty] || 'Hard'}
                        </>
                      ) : (
                        <>
                          <Users aria-hidden="true" strokeWidth={2.1} /> Player vs Player
                        </>
                      )}
                      {h.moves ? ` · ${h.moves} moves` : ''}
                    </span>
                  </span>
                  <time className="history-time" dateTime={new Date(h.date).toISOString()}>
                    {timeAgo(h.date)}
                  </time>
                </li>
              ))}
            </ol>
          )}
        </section>
      </Modal>
      <ConfirmDialog
        open={open && confirming}
        title="Reset statistics?"
        message="All recorded games, wins and match history will be permanently deleted from this device."
        confirmLabel="Reset everything"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          reset();
          setConfirming(false);
        }}
      />
    </>
  );
}
