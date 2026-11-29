import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { load, save } from '../lib/storage.js';
import { playSound, startMusic, stopMusic, unlockAudio } from '../lib/audio.js';
import { vibrate } from '../lib/haptics.js';

export const DEFAULT_SETTINGS = {
  sound: true,
  music: false,
  theme: 'dark',
  animations: true,
  vibration: true,
};

function sanitize(raw) {
  const s = { ...DEFAULT_SETTINGS };
  if (raw && typeof raw === 'object') {
    for (const k of ['sound', 'music', 'animations', 'vibration']) {
      if (typeof raw[k] === 'boolean') s[k] = raw[k];
    }
    if (raw.theme === 'light' || raw.theme === 'dark') s.theme = raw.theme;
  }
  return s;
}

const SettingsContext = createContext(null);

function usePrefersReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.(query).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return undefined;
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  return reduced;
}

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => sanitize(load('settings', null)));
  const systemReduced = usePrefersReducedMotion();
  const motion = settings.animations && !systemReduced;

  useEffect(() => {
    save('settings', settings);
  }, [settings]);

  // Theme + motion are applied on <html> so CSS can react globally.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = settings.theme;
    root.dataset.motion = motion ? 'on' : 'off';
    root.style.colorScheme = settings.theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', settings.theme === 'light' ? '#F4F4FA' : '#09090F');
  }, [settings.theme, motion]);

  // Background music. Browsers only allow audio after a user gesture, so if
  // music is enabled on load we start it on the first interaction.
  useEffect(() => {
    if (!settings.music) {
      stopMusic();
      return undefined;
    }
    const begin = () => {
      unlockAudio();
      startMusic();
    };
    begin();
    window.addEventListener('pointerdown', begin, { once: true });
    window.addEventListener('keydown', begin, { once: true });
    return () => {
      window.removeEventListener('pointerdown', begin);
      window.removeEventListener('keydown', begin);
    };
  }, [settings.music]);

  useEffect(() => () => stopMusic(), []);

  const update = useCallback((key, value) => {
    setSettings((prev) => sanitize({ ...prev, [key]: value }));
  }, []);

  const sound = useCallback(
    (name) => {
      if (settings.sound) playSound(name);
    },
    [settings.sound],
  );

  const haptic = useCallback(
    (pattern = 12) => {
      if (settings.vibration) vibrate(pattern);
    },
    [settings.vibration],
  );

  const value = useMemo(
    () => ({ settings, update, motion, systemReduced, sound, haptic }),
    [settings, update, motion, systemReduced, sound, haptic],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside <SettingsProvider>');
  return ctx;
}
