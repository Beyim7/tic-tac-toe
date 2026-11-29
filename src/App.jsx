import { useCallback, useEffect, useRef, useState } from 'react';
import HomeScreen from './screens/HomeScreen.jsx';
import GameScreen from './screens/GameScreen.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import StatsModal from './components/StatsModal.jsx';
import { useSettings } from './state/SettingsContext.jsx';
import { load, save } from './lib/storage.js';
import { unlockAudio } from './lib/audio.js';

function loadConfig() {
  const raw = load('config', null);
  return {
    mode: raw?.mode === 'pvp' ? 'pvp' : 'ai',
    difficulty: ['easy', 'medium', 'hard'].includes(raw?.difficulty) ? raw.difficulty : 'medium',
  };
}

const EXIT_MS = 220;

export default function App() {
  const { motion } = useSettings();
  const [config, setConfig] = useState(loadConfig);
  const [screen, setScreen] = useState('home');
  const [leaving, setLeaving] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [matchId, setMatchId] = useState(0);
  const timer = useRef(null);

  useEffect(() => {
    save('config', config);
  }, [config]);

  // Unlock Web Audio on the first interaction anywhere.
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const navigate = useCallback(
    (next) => {
      clearTimeout(timer.current);
      const go = () => {
        if (next === 'game') setMatchId((id) => id + 1);
        setScreen(next);
        setLeaving(false);
        window.scrollTo(0, 0);
      };
      if (!motion) return go();
      setLeaving(true);
      timer.current = setTimeout(go, EXIT_MS);
      return undefined;
    },
    [motion],
  );

  return (
    <div className="app">
      <div className="ambient" aria-hidden="true">
        <span className="ambient-glow glow-a" />
        <span className="ambient-glow glow-b" />
        <span className="ambient-grid" />
      </div>

      <div key={`${screen}-${matchId}`} className={`screen-host ${leaving ? 'is-leaving' : 'is-entering'}`}>
        {screen === 'home' ? (
          <HomeScreen
            config={config}
            setConfig={setConfig}
            onPlay={() => navigate('game')}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenStats={() => setStatsOpen(true)}
          />
        ) : (
          <GameScreen
            config={config}
            onExit={() => navigate('home')}
            onOpenSettings={() => setSettingsOpen(true)}
            settingsOpen={settingsOpen}
          />
        )}
      </div>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <StatsModal open={statsOpen} onClose={() => setStatsOpen(false)} />
    </div>
  );
}
