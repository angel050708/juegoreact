import { shuffleArray } from '../utils/shuffle'

const POKEMON_ID_RANGE = 151

export async function fetchRandomPokemonSet(count = 6) {
  const allIds = Array.from({ length: POKEMON_ID_RANGE }, (_, i) => i + 1)
  const ids = shuffleArray(allIds).slice(0, count)

  const responses = await Promise.all(
    ids.map((id) => fetch(`https://pokeapi.co/api/v2/pokemon/${id}`))
  )
  const data = await Promise.all(responses.map((res) => res.json()))

  return data.map((pokemon) => ({
    id: pokemon.id,
    name: pokemon.name,
    image: pokemon.sprites.front_default,
  }))
}
