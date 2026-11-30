import Mark from './Mark.jsx';

/** Player profile + score card used in the in-game scoreboard. */
export default function PlayerCard({ player, name, caption, score, active, highlight, side = 'left' }) {
  return (
    <section
      className={`player-card player-${player.toLowerCase()} side-${side} ${active ? 'is-active' : ''} ${
        highlight ? 'is-scored' : ''
      }`}
      aria-label={`${name}, ${score} ${score === 1 ? 'win' : 'wins'}${active ? ', current turn' : ''}`}
    >
      <div className="player-avatar" aria-hidden="true">
        <Mark player={player} animate={false} />
      </div>
      <div className="player-meta">
        <span className="player-name">{name}</span>
        <span className="player-caption">{caption}</span>
      </div>
      <span className="player-score" aria-hidden="true" key={score}>
        {score}
      </span>
      <span className="player-turn-bar" aria-hidden="true" />
    </section>
  );
}
