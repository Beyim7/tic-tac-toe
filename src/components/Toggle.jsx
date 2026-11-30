import { useSettings } from '../state/SettingsContext.jsx';

/** Accessible switch (role="switch"). */
export default function Toggle({ checked, onChange, label, id, disabled }) {
  const { sound, haptic } = useSettings();
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={`toggle ${checked ? 'is-on' : ''}`}
      onClick={() => {
        sound('toggle');
        haptic(8);
        onChange(!checked);
      }}
    >
      <span className="toggle-thumb" />
    </button>
  );
}
