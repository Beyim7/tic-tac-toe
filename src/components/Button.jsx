import { forwardRef } from 'react';
import { useSettings } from '../state/SettingsContext.jsx';

/**
 * Reusable button. variant: primary | secondary | ghost | danger
 * size: md | lg | sm. Plays a subtle click + haptic unless `silent`.
 */
const Button = forwardRef(function Button(
  { variant = 'secondary', size = 'md', icon: Icon, iconRight: IconRight, children, className = '', onClick, silent, block, ...rest },
  ref,
) {
  const { sound, haptic } = useSettings();
  const handle = (e) => {
    if (!silent) {
      sound('click');
      haptic(8);
    }
    onClick?.(e);
  };
  return (
    <button
      ref={ref}
      type="button"
      className={`btn btn-${variant} btn-${size} ${block ? 'btn-block' : ''} ${className}`}
      onClick={handle}
      {...rest}
    >
      {Icon && <Icon className="btn-icon" aria-hidden="true" strokeWidth={2.2} />}
      {children != null && <span className="btn-label">{children}</span>}
      {IconRight && <IconRight className="btn-icon" aria-hidden="true" strokeWidth={2.2} />}
    </button>
  );
});

export default Button;

export const IconButton = forwardRef(function IconButton(
  { icon: Icon, label, className = '', onClick, silent, badge, ...rest },
  ref,
) {
  const { sound, haptic } = useSettings();
  return (
    <button
      ref={ref}
      type="button"
      className={`icon-btn ${className}`}
      aria-label={label}
      title={label}
      onClick={(e) => {
        if (!silent) {
          sound('click');
          haptic(8);
        }
        onClick?.(e);
      }}
      {...rest}
    >
      <Icon aria-hidden="true" strokeWidth={2.1} />
      {badge}
    </button>
  );
});
