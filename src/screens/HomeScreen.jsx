import { Users, Cpu, Play, Settings, ChartColumn, ChevronRight, Feather, Zap, Brain } from 'lucide-react';
import Button, { IconButton } from '../components/Button.jsx';
import Segmented from '../components/Segmented.jsx';
import DemoBoard from '../components/DemoBoard.jsx';
import Mark from '../components/Mark.jsx';
import { useStats } from '../state/StatsContext.jsx';
import { useSettings } from '../state/SettingsContext.jsx';

const DIFFICULTY_INFO = {
  easy: 'Random moves — relaxed and casual.',
  medium: 'Blocks and attacks, but can be outsmarted.',
  hard: 'Unbeatable minimax. A draw is a victory.',
};

function ModeCard({ value, current, onSelect, icon: Icon, title, caption }) {
  const { sound, haptic } = useSettings();
  const active = value === current;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      tabIndex={active ? 0 : -1}
      className={`mode-card ${active ? 'is-active' : ''}`}
      onClick={() => {
        if (!active) {
          sound('toggle');
          haptic(8);
        }
        onSelect(value);
      }}
    >
      <span className="mode-icon" aria-hidden="true">
        <Icon strokeWidth={2.1} />
      </span>
      <span className="mode-text">
        <span className="mode-title">{title}</span>
        <span className="mode-caption">{caption}</span>
      </span>
      <span className="mode-check" aria-hidden="true" />
    </button>
  );
}

export default function HomeScreen({ config, setConfig, onPlay, onOpenSettings, onOpenStats }) {
  const { summary } = useStats();
  const isAI = config.mode === 'ai';

  const onModeKeys = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      const next = config.mode === 'ai' ? 'pvp' : 'ai';
      setConfig((c) => ({ ...c, mode: next }));
      requestAnimationFrame(() => e.currentTarget?.querySelector('[aria-checked="true"]')?.focus());
    }
  };

  return (
    <div className="screen home">
      <header className="topbar">
        <div className="brand-chip" aria-hidden="true">
          <Mark player="X" animate={false} />
          <Mark player="O" animate={false} />
        </div>
        <div className="topbar-actions">
          <IconButton icon={ChartColumn} label="Statistics" onClick={onOpenStats} />
          <IconButton icon={Settings} label="Settings" onClick={onOpenSettings} className="spin-hover" />
        </div>
      </header>

      <main className="home-main">
        <section className="hero" aria-labelledby="game-title">
          <div className="hero-art">
            <span className="orb orb-x" aria-hidden="true">
              <Mark player="X" animate={false} />
            </span>
            <span className="orb orb-o" aria-hidden="true">
              <Mark player="O" animate={false} />
            </span>
            <DemoBoard />
          </div>
          <h1 id="game-title" className="logo">
            <span className="logo-line">Tic</span>
            <span className="logo-line logo-accent">Tac</span>
            <span className="logo-line">Toe</span>
          </h1>
          <p className="tagline">The timeless classic, beautifully reimagined.</p>
        </section>

        <section className="setup card" aria-label="Game setup">
          <div className="field">
            <span className="field-label" id="mode-label">
              Game mode
            </span>
            <div className="mode-grid" role="radiogroup" aria-labelledby="mode-label" onKeyDown={onModeKeys}>
              <ModeCard
                value="pvp"
                current={config.mode}
                onSelect={(mode) => setConfig((c) => ({ ...c, mode }))}
                icon={Users}
                title="Player vs Player"
                caption="Two players, one device"
              />
              <ModeCard
                value="ai"
                current={config.mode}
                onSelect={(mode) => setConfig((c) => ({ ...c, mode }))}
                icon={Cpu}
                title="Player vs AI"
                caption="Challenge the computer"
              />
            </div>
          </div>

          <div className={`field collapsible ${isAI ? 'is-open' : ''}`} aria-hidden={!isAI} inert={!isAI ? true : undefined}>
            <div className="collapsible-inner">
              <span className="field-label" id="diff-label">
                Difficulty
              </span>
              <Segmented
                label="Difficulty"
                value={config.difficulty}
                onChange={(difficulty) => setConfig((c) => ({ ...c, difficulty }))}
                options={[
                  { value: 'easy', label: 'Easy', icon: Feather, tone: 'easy' },
                  { value: 'medium', label: 'Medium', icon: Zap, tone: 'medium' },
                  { value: 'hard', label: 'Hard', icon: Brain, tone: 'hard' },
                ]}
              />
              <p className="field-hint" aria-live="polite">
                {DIFFICULTY_INFO[config.difficulty]}
              </p>
            </div>
          </div>

          <Button variant="primary" size="xl" block icon={Play} className="play-btn" onClick={onPlay}>
            Play
          </Button>

          <button type="button" className="stats-strip" onClick={onOpenStats} aria-label="View statistics">
            <span className="stats-strip-item">
              <strong>{summary.total}</strong>
              <span>Games</span>
            </span>
            <span className="stats-strip-sep" aria-hidden="true" />
            <span className="stats-strip-item">
              <strong>{summary.winRate}%</strong>
              <span>Win vs AI</span>
            </span>
            <span className="stats-strip-sep" aria-hidden="true" />
            <span className="stats-strip-item">
              <strong>{summary.draws}</strong>
              <span>Draws</span>
            </span>
            <ChevronRight className="stats-strip-chev" aria-hidden="true" strokeWidth={2.2} />
          </button>
        </section>
      </main>

      <footer className="footer">
        <span>v1.0.0</span>
        <span className="dot" aria-hidden="true" />
        <span>Works offline</span>
      </footer>
    </div>
  );
}
