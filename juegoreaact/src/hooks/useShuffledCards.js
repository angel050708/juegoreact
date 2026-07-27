import { useState, useEffect } from 'react'
import { fetchRandomPokemonSet } from '../api/pokemon'
import { shuffleArray } from '../utils/shuffle'

const CARD_COUNT = 6

export function useShuffledCards() {
  const [cards, setCards] = useState([])
  const [round, setRound] = useState({ clickedIds: new Set(), score: 0 })
  const [bestScore, setBestScore] = useState(
    () => Number(localStorage.getItem('bestScore')) || 0
  )

  useEffect(() => {
    let cancelled = false
    fetchRandomPokemonSet(CARD_COUNT).then((fetched) => {
      if (!cancelled) setCards(shuffleArray(fetched))
    })
    return () => {
      cancelled = true
    }
  }, [])

  function handleCardClick(id) {
    const alreadyClicked = round.clickedIds.has(id)
    const nextScore = alreadyClicked ? 0 : round.score + 1

    setRound(
      alreadyClicked
        ? { clickedIds: new Set(), score: 0 }
        : { clickedIds: new Set(round.clickedIds).add(id), score: nextScore }
    )
    setCards((prev) => shuffleArray(prev))

    if (nextScore > bestScore) {
      setBestScore(nextScore)
      localStorage.setItem('bestScore', String(nextScore))
    }
  }

  return { cards, score: round.score, bestScore, handleCardClick }
}
