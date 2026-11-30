import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Settings, Undo2, RotateCcw, RefreshCw, Trophy, LogOut } from 'lucide-react';
import Board from '../components/Board.jsx';
import PlayerCard from '../components/PlayerCard.jsx';
import Button, { IconButton } from '../components/Button.jsx';
import ResultModal from '../components/ResultModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Confetti from '../components/Confetti.jsx';
import Mark from '../components/Mark.jsx';
import { useGame, COMPUTER } from '../hooks/useGame.js';
import { useSettings } from '../state/SettingsContext.jsx';

const DIFF_LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

export default function GameScreen({ config, onExit, onOpenSettings, settingsOpen }) {
  const { mode, difficulty } = config;
  const isAI = mode === 'ai';
  const [showResult, setShowResult] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const game = useGame({ mode, difficulty, paused: settingsOpen || confirmExit });
  const { motion } = useSettings();
  const { result, turn, aiTurn, scores, round } = game;
  const [confettiKey, setConfettiKey] = useState(0);
  // Snapshot of the finished round so the result sheet stays stable while it
  // animates out (the live game state has already moved on by then).
  const [snapshot, setSnapshot] = useState(null);

  const names = useMemo(
    () => (isAI ? { X: 'You', O: 'Computer' } : { X: 'Player X', O: 'Player O' }),
    [isAI],
  );
  const captions = isAI
    ? { X: 'Human', O: `${DIFF_LABEL[difficulty]} AI` }
    : { X: 'Player one', O: 'Player two' };

  const confettiColors = useMemo(
    () =>
      result.winner === 'O'
        ? ['#22D3EE', '#67E8F9', '#A5F3FC', '#8B5CF6', '#F8FAFC']
        : ['#A78BFA', '#8B5CF6', '#C4B5FD', '#22D3EE', '#F8FAFC'],
    [result.winner],
  );

  // Open the result sheet shortly after a round ends so the winning line
  // animation can play first.
  const roundOver = result.status !== 'playing';
  useEffect(() => {
    if (!roundOver) {
      setShowResult(false);
      return undefined;
    }
    setSnapshot({ result, scores, round });
    if (result.status === 'won' && motion) setConfettiKey((k) => k + 1);
    const t = setTimeout(() => setShowResult(true), motion ? 1050 : 350);
    return () => clearTimeout(t);
    // Only re-run when a round actually finishes / resets.
  }, [roundOver, round, game.moves.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Global shortcuts: U = undo, R = restart / next round.
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || showResult || confirmExit || settingsOpen) return;
      if (document.querySelector('.modal-root')) return;
      const k = e.key.toLowerCase();
      if (k === 'u' && game.canUndo) game.undo();
      else if (k === 'r') (roundOver ? game.nextRound : game.restartRound)();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game, roundOver, showResult, confirmExit, settingsOpen]);

  const requestExit = () => {
    if (game.moves.length > 0 && !roundOver) setConfirmExit(true);
    else onExit();
  };

  let status;
  if (result.status === 'won') {
    status = (
      <>
        <Trophy aria-hidden="true" strokeWidth={2.2} />
        <span>{isAI ? (result.winner === COMPUTER ? 'Computer wins' : 'You win!') : `${names[result.winner]} wins!`}</span>
      </>
    );
  } else if (result.status === 'draw') {
    status = <span>It&apos;s a draw</span>;
  } else if (aiTurn) {
    status = (
      <>
        <span>Computer is thinking</span>
        <span className="thinking" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </>
    );
  } else {
    status = (
      <>
        <Mark player={turn} animate={false} className="status-mark" />
        <span>{isAI ? 'Your turn' : `${names[turn]}'s turn`}</span>
      </>
    );
  }

  return (
    <div className="screen game">
      <header className="topbar game-topbar">
        <IconButton icon={ArrowLeft} label="Exit to home" onClick={requestExit} />
        <div className="game-title">
          <span className="game-title-main">Round {round}</span>
          <span className="game-title-sub">{isAI ? `vs AI · ${DIFF_LABEL[difficulty]}` : 'Player vs Player'}</span>
        </div>
        <IconButton icon={Settings} label="Settings" onClick={onOpenSettings} className="spin-hover" />
      </header>

      <main className="game-main">
        <section className="scoreboard" aria-label="Scoreboard">
          <PlayerCard
            player="X"
            name={names.X}
            caption={captions.X}
            score={scores.X}
            active={!roundOver && turn === 'X'}
            highlight={game.lastScored === 'X'}
          />
          <div className="draws-pill" aria-label={`Draws: ${scores.draws}`}>
            <span className="draws-label">Draws</span>
            <strong key={scores.draws} className={game.lastScored === 'draws' ? 'bump' : ''}>
              {scores.draws}
            </strong>
          </div>
          <PlayerCard
            player="O"
            side="right"
            name={names.O}
            caption={captions.O}
            score={scores.O}
            active={!roundOver && turn === 'O'}
            highlight={game.lastScored === 'O'}
          />
        </section>

        <div className="board-area">
          <div
            className={`turn-indicator ${roundOver ? `is-over ${result.winner ? `win-${result.winner.toLowerCase()}` : 'is-draw'}` : `turn-${turn.toLowerCase()}`}`}
            role="status"
            aria-live="polite"
          >
            {status}
          </div>

          <div className="board-wrap">
            <Board
              board={game.board}
              onPlay={(i) => game.play(i)}
              interactive={!roundOver && !aiTurn}
              turn={turn}
              winLine={result.line}
              status={result.status}
              lastMove={game.lastMove}
              roundKey={`${round}`}
            />
          </div>
        </div>

        <nav className="controls" aria-label="Game controls">
          <Button icon={Undo2} onClick={game.undo} disabled={!game.canUndo} silent aria-keyshortcuts="U">
            Undo
          </Button>
          {roundOver ? (
            <Button variant="primary" icon={RotateCcw} onClick={game.nextRound} silent aria-keyshortcuts="R">
              Next round
            </Button>
          ) : (
            <Button
              icon={RotateCcw}
              onClick={game.restartRound}
              disabled={game.moves.length === 0}
              silent
              aria-keyshortcuts="R"
            >
              Restart
            </Button>
          )}
          <Button icon={RefreshCw} onClick={() => game.newMatch()} silent disabled={round === 1 && game.moves.length === 0 && scores.X + scores.O + scores.draws === 0}>
            New match
          </Button>
          <Button icon={LogOut} onClick={requestExit} className="exit-btn">
            Exit
          </Button>
        </nav>
      </main>

      <Confetti fire={confettiKey} colors={confettiColors} />

      {snapshot && (
      <ResultModal
        open={showResult && roundOver && !settingsOpen}
        result={snapshot.result}
        mode={mode}
        difficulty={difficulty}
        round={snapshot.round}
        scores={snapshot.scores}
        names={names}
        onClose={() => setShowResult(false)}
        onPlayAgain={() => game.nextRound()}
        onNewMatch={() => game.newMatch()}
        onHome={onExit}
      />
      )}

      <ConfirmDialog
        open={confirmExit}
        tone="primary"
        icon={LogOut}
        title="Leave this match?"
        message="The current round will be lost. Finished games are already saved to your statistics."
        confirmLabel="Leave"
        cancelLabel="Keep playing"
        onCancel={() => setConfirmExit(false)}
        onConfirm={() => {
          setConfirmExit(false);
          onExit();
        }}
      />
    </div>
  );
}
