import { useRef } from 'react';
import { useSettings } from '../state/SettingsContext.jsx';

/**
 * Segmented control implemented as an ARIA radiogroup with roving focus
 * (arrow keys move + select, like native radio buttons).
 */
export default function Segmented({ options, value, onChange, label, className = '' }) {
  const { sound, haptic } = useSettings();
  const refs = useRef([]);
  const index = Math.max(0, options.findIndex((o) => o.value === value));

  const select = (i, focus) => {
    const opt = options[i];
    if (opt.value !== value) {
      sound('toggle');
      haptic(8);
      onChange(opt.value);
    }
    if (focus) refs.current[i]?.focus();
  };

  const onKeyDown = (e) => {
    const n = options.length;
    let next = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (index + 1) % n;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (index - 1 + n) % n;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = n - 1;
    if (next != null) {
      e.preventDefault();
      select(next, true);
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`segmented ${className}`}
      style={{ '--count': options.length, '--index': index }}
      onKeyDown={onKeyDown}
    >
      <span className="segmented-indicator" aria-hidden="true" data-tone={options[index]?.tone} />
      {options.map((opt, i) => {
        const Icon = opt.icon;
        const active = i === index;
        return (
          <button
            key={opt.value}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            className={`segmented-option ${active ? 'is-active' : ''}`}
            onClick={() => select(i, false)}
          >
            {Icon && <Icon aria-hidden="true" strokeWidth={2.2} />}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
