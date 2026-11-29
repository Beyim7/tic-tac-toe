import { useId } from 'react';
import { RotateCcw, RefreshCw, House } from 'lucide-react';
import Modal from './Modal.jsx';
import Button from './Button.jsx';
import Mark from './Mark.jsx';

/**
 * End-of-round results. Escape / backdrop closes it so players can inspect
 * the final board; the in-game controls then offer "Next round".
 */
export default function ResultModal({ open, result, mode, difficulty, round, scores, names, onPlayAgain, onNewMatch, onHome, onClose }) {
  const titleId = useId();
  const isDraw = result.status === 'draw';
  const winner = result.winner;
  const cpuWon = mode === 'ai' && winner === 'O';
  const diffLabel = difficulty ? difficulty[0].toUpperCase() + difficulty.slice(1) : '';

  let subtitle = '';
  if (isDraw) subtitle = 'Perfectly matched. Nobody takes this round.';
  else if (mode === 'ai') subtitle = cpuWon ? `The ${diffLabel} AI takes round ${round}.` : `You beat the ${diffLabel} AI. Nicely played!`;
  else subtitle = `${names[winner]} takes round ${round}.`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      hideHeader
      size="sm"
      labelledBy={titleId}
      className={`result-modal ${isDraw ? 'is-draw' : `win-${winner?.toLowerCase()}`}`}
    >
      <button type="button" className="sr-only" onClick={onClose}>
        Close and view board
      </button>
      <div className="result-visual" aria-hidden="true">
        {isDraw ? (
          <div className="result-draw-marks">
            <Mark player="X" />
            <Mark player="O" />
          </div>
        ) : (
          <div className="result-winner-mark">
            <span className="result-rays" />
            <Mark player={winner} />
          </div>
        )}
      </div>

      <p className="eyebrow result-eyebrow">{isDraw ? `Round ${round}` : cpuWon ? 'Computer wins' : names[winner]}</p>
      <h2 id={titleId} className="result-title">
        {isDraw ? "It's a draw!" : 'Winner!'}
      </h2>
      <p className="result-subtitle">{subtitle}</p>

      <div className="result-score" aria-label={`Score: ${names.X} ${scores.X}, draws ${scores.draws}, ${names.O} ${scores.O}`}>
        <div className="rs-item rs-x">
          <Mark player="X" animate={false} />
          <strong key={`x${scores.X}`} className={winner === 'X' ? 'bump' : ''}>{scores.X}</strong>
        </div>
        <div className="rs-item rs-d">
          <span>Draws</span>
          <strong key={`d${scores.draws}`} className={isDraw ? 'bump' : ''}>{scores.draws}</strong>
        </div>
        <div className="rs-item rs-o">
          <strong key={`o${scores.O}`} className={winner === 'O' ? 'bump' : ''}>{scores.O}</strong>
          <Mark player="O" animate={false} />
        </div>
      </div>

      <div className="result-actions">
        <Button variant="primary" size="lg" block icon={RotateCcw} onClick={onPlayAgain} data-autofocus>
          Play again
        </Button>
        <div className="result-actions-row">
          <Button variant="secondary" icon={RefreshCw} onClick={onNewMatch}>
            New match
          </Button>
          <Button variant="secondary" icon={House} onClick={onHome}>
            Home
          </Button>
        </div>
      </div>
    </Modal>
  );
}
