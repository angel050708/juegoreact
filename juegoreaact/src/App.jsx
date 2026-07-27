import { useShuffledCards } from './hooks/useShuffledCards'
import Scoreboard from './components/Scoreboard'
import CardGrid from './components/CardGrid'
import './App.css'

function App() {
  const { cards, score, bestScore, handleCardClick } = useShuffledCards()

  return (
    <main className="app">
      <h1>No repitas la carta</h1>
      <p className="subtitle">
        Click una carta que no hayas clickeado. Repetir una reinicia el score.
      </p>
      <Scoreboard score={score} bestScore={bestScore} />
      {cards.length > 0 && score === cards.length && (
        <p className="win-message">¡Ganaste! Score máximo alcanzado.</p>
      )}
      {cards.length === 0 ? (
        <p className="loading">Cargando…</p>
      ) : (
        <CardGrid cards={cards} onCardClick={handleCardClick} />
      )}
    </main>
  )
}

export default App
