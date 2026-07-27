import { useState, useEffect, useCallback } from 'react'
import { fetchRandomPokemonSet } from '../api/pokemon'

const CARD_COUNT = 6

function shuffleArray(array) {
  const copy = [...array]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function useShuffledCards() {
  const [cards, setCards] = useState([])
  const [round, setRound] = useState({ clickedIds: new Set(), score: 0 })
  const [bestScore, setBestScore] = useState(
    () => Number(localStorage.getItem('bestScore')) || 0
  )
  const { score } = round

  useEffect(() => {
    let cancelled = false
    fetchRandomPokemonSet(CARD_COUNT).then((fetched) => {
      if (!cancelled) setCards(shuffleArray(fetched))
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (score > bestScore) {
      setBestScore(score)
      localStorage.setItem('bestScore', String(score))
    }
  }, [score, bestScore])

  const handleCardClick = useCallback((id) => {
    setRound((prev) => {
      if (prev.clickedIds.has(id)) {
        return { clickedIds: new Set(), score: 0 }
      }
      return { clickedIds: new Set(prev.clickedIds).add(id), score: prev.score + 1 }
    })
    setCards((prev) => shuffleArray(prev))
  }, [])

  return { cards, score, bestScore, handleCardClick }
}
