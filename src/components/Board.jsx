import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Mark from './Mark.jsx';

const ROW_NAMES = ['top', 'middle', 'bottom'];
const COL_NAMES = ['left', 'center', 'right'];

function cellLabel(i, value) {
  const r = Math.floor(i / 3);
  const c = i % 3;
  const pos = r === 1 && c === 1 ? 'center' : `${ROW_NAMES[r]} ${COL_NAMES[c]}`;
  return `${pos} cell, ${value ? value : 'empty'}`;
}

/**
 * The 3×3 board. Cells are real buttons with a roving tabindex so the board
 * is one Tab stop and arrow keys move between cells (WAI-ARIA grid pattern).
 */
export default function Board({
  board,
  onPlay,
  interactive,
  turn,
  winLine,
  status,
  lastMove,
  roundKey,
}) {
  const boardRef = useRef(null);
  const cellRefs = useRef([]);
  const [focusIndex, setFocusIndex] = useState(4);
  const [line, setLine] = useState(null);

  // Precisely position the winning line using measured cell centres.
  const measure = useCallback(() => {
    if (!winLine || !boardRef.current) {
      setLine(null);
      return;
    }
    const box = boardRef.current.getBoundingClientRect();
    const a = cellRefs.current[winLine[0]]?.getBoundingClientRect();
    const b = cellRefs.current[winLine[2]]?.getBoundingClientRect();
    if (!a || !b) return;
    const ax = a.left + a.width / 2 - box.left;
    const ay = a.top + a.height / 2 - box.top;
    const bx = b.left + b.width / 2 - box.left;
    const by = b.top + b.height / 2 - box.top;
    // Extend slightly past the outer cells.
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const ext = a.width * 0.32;
    setLine({
      w: box.width,
      h: box.height,
      x1: ax - (dx / len) * ext,
      y1: ay - (dy / len) * ext,
      x2: bx + (dx / len) * ext,
      y2: by + (dy / len) * ext,
    });
  }, [winLine]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    if (!winLine || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => measure());
    ro.observe(boardRef.current);
    return () => ro.disconnect();
  }, [winLine, measure]);

  const onKeyDown = (e) => {
    const r = Math.floor(focusIndex / 3);
    const c = focusIndex % 3;
    let next = null;
    switch (e.key) {
      case 'ArrowUp':
        next = ((r + 2) % 3) * 3 + c;
        break;
      case 'ArrowDown':
        next = ((r + 1) % 3) * 3 + c;
        break;
      case 'ArrowLeft':
        next = r * 3 + ((c + 2) % 3);
        break;
      case 'ArrowRight':
        next = r * 3 + ((c + 1) % 3);
        break;
      case 'Home':
        next = r * 3;
        break;
      case 'End':
        next = r * 3 + 2;
        break;
      default:
        if (/^[1-9]$/.test(e.key)) {
          // Number keys 1–9 map to cells (reading order) for quick play.
          next = Number(e.key) - 1;
          setFocusIndex(next);
          cellRefs.current[next]?.focus();
          if (interactive && !board[next]) onPlay(next);
          e.preventDefault();
          return;
        }
    }
    if (next != null) {
      e.preventDefault();
      setFocusIndex(next);
      cellRefs.current[next]?.focus();
    }
  };

  const winner = status === 'won' && winLine ? board[winLine[0]] : null;

  return (
    <div
      ref={boardRef}
      className={`board ${interactive ? 'is-interactive' : ''} status-${status} ${
        winner ? `winner-${winner.toLowerCase()}` : ''
      } turn-${turn.toLowerCase()}`}
      role="grid"
      aria-label="Tic-tac-toe board"
      aria-rowcount={3}
      aria-colcount={3}
      onKeyDown={onKeyDown}
    >
      {[0, 1, 2].map((r) => (
        <div role="row" className="board-row" key={r} aria-rowindex={r + 1}>
          {[0, 1, 2].map((c) => {
            const i = r * 3 + c;
            const value = board[i];
            const isWin = winLine?.includes(i);
            const disabled = !interactive || !!value;
            return (
              <div role="gridcell" key={i} className="board-gridcell" aria-colindex={c + 1}>
                <button
                  ref={(el) => (cellRefs.current[i] = el)}
                  type="button"
                  className={`cell ${value ? `has-${value.toLowerCase()}` : 'is-empty'} ${
                    isWin ? 'is-win' : ''
                  } ${winLine && !isWin ? 'is-dim' : ''} ${lastMove === i ? 'is-last' : ''}`}
                  style={isWin ? { '--win-order': winLine.indexOf(i) } : undefined}
                  tabIndex={focusIndex === i ? 0 : -1}
                  aria-label={cellLabel(i, value)}
                  aria-disabled={disabled}
                  onFocus={() => setFocusIndex(i)}
                  onClick={() => {
                    if (!disabled) onPlay(i);
                  }}
                >
                  {value ? (
                    <Mark key={`${roundKey}-${i}-${value}`} player={value} />
                  ) : (
                    interactive && <Mark player={turn} animate={false} className="ghost" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      ))}
      {line && (
        <svg
          className="win-line"
          viewBox={`0 0 ${line.w} ${line.h}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <line x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} pathLength="1" className="win-line-glow" />
          <line x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} pathLength="1" className="win-line-core" />
        </svg>
      )}
    </div>
  );
}
