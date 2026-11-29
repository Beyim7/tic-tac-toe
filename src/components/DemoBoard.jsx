import { useEffect, useState } from 'react';
import Mark from './Mark.jsx';
import { useSettings } from '../state/SettingsContext.jsx';

// A short scripted game that loops on the home screen.
const SCRIPT = { moves: [4, 1, 0, 8, 6, 2, 3], win: [0, 3, 6] };
const STATIC = ['O', null, 'X', null, 'X', null, 'X', null, 'O'];

/** Decorative animated mini-board for the hero. Hidden from assistive tech. */
export default function DemoBoard() {
  const { motion } = useSettings();
  const [step, setStep] = useState(0);
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (!motion) return undefined;
    const total = SCRIPT.moves.length;
    const delay = step === 0 ? 700 : step < total ? 560 : 2600;
    const t = setTimeout(() => {
      if (step < total) setStep((s) => s + 1);
      else {
        setStep(0);
        setCycle((c) => c + 1);
      }
    }, delay);
    return () => clearTimeout(t);
  }, [step, motion]);

  let cells;
  let win = null;
  if (motion) {
    cells = Array(9).fill(null);
    SCRIPT.moves.slice(0, step).forEach((m, i) => (cells[m] = i % 2 === 0 ? 'X' : 'O'));
    if (step === SCRIPT.moves.length) win = SCRIPT.win;
  } else {
    cells = STATIC;
  }

  return (
    <div className="demo-board" aria-hidden="true">
      {cells.map((v, i) => (
        <div key={i} className={`demo-cell ${win?.includes(i) ? 'is-win' : ''} ${win && !win.includes(i) ? 'is-dim' : ''}`}>
          {v && <Mark key={`${cycle}-${i}`} player={v} />}
        </div>
      ))}
      {win && <span className="demo-line" />}
    </div>
  );
}
