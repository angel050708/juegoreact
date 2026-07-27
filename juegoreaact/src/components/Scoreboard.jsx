export default function Scoreboard({ score, bestScore }) {
  return (
    <div className="scoreboard">
      <span className="scoreboard-item">Score: {score}</span>
      <span className="scoreboard-item">Best Score: {bestScore}</span>
    </div>
  )
}
