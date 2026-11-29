/**
 * Animated X / O glyphs. Strokes "draw in" using pathLength + dashoffset,
 * which is cheap (compositor-friendly) and fully disabled in reduced motion.
 */
export default function Mark({ player, className = '', animate = true, title }) {
  const cls = `mark mark-${player.toLowerCase()} ${animate ? 'is-animated' : ''} ${className}`;
  return (
    <svg
      className={cls}
      viewBox="0 0 100 100"
      aria-hidden={title ? undefined : 'true'}
      role={title ? 'img' : undefined}
      aria-label={title}
      focusable="false"
    >
      {player === 'X' ? (
        <>
          <line className="stroke s1" x1="26" y1="26" x2="74" y2="74" pathLength="1" />
          <line className="stroke s2" x1="74" y1="26" x2="26" y2="74" pathLength="1" />
        </>
      ) : (
        <circle className="stroke s1" cx="50" cy="50" r="25" pathLength="1" />
      )}
    </svg>
  );
}
