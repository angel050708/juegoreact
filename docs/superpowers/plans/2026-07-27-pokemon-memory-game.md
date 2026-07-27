# Pokémon "No repitas la carta" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a 6-card React game where clicking an unclicked Pokémon card scores a point and reshuffles all cards; clicking an already-clicked card resets the score and updates a localStorage-persisted Best Score.

**Architecture:** Vite/React 19 scaffold at `juegoreaact/` already exists (default template). Add `src/api/pokemon.js` (PokéAPI fetch), `src/hooks/useShuffledCards.js` (all game state), and three presentational components (`Card`, `CardGrid`, `Scoreboard`), then rewrite `App.jsx` to wire them.

**Tech Stack:** React 19, Vite, plain `fetch` to `https://pokeapi.co/api/v2/pokemon/{id}`, `localStorage` for Best Score. No test framework configured — verification is manual per spec (no automated tests in scope).

## Global Constraints

- 6 cards, PokéAPI ids 1–151 (gen 1), unique per set via shuffle-then-slice.
- Reorder function is a pure `shuffleArray` (Fisher-Yates), never mutates state directly.
- `handleCardClick`: click on unclicked card → score+1, reorder; click on already-clicked card → score resets to 0, reorder (same reorder call either way).
- Best Score read via `Number(localStorage.getItem('bestScore')) || 0`; written via a `useEffect([score, bestScore])` side effect, never inside a setState updater.
- Mount effect lives inside the hook, calls `fetchRandomPokemonSet` then `shuffleArray` on the result before storing in state.
- No error handling for network failures, no automated tests (explicit scope-cut in spec `docs/superpowers/specs/2026-07-27-pokemon-memory-game-design.md`).
- Simple styling: flat, no gradients/heavy shadows.

---

### Task 1: PokéAPI fetch module

**Files:**
- Create: `juegoreaact/src/api/pokemon.js`

**Interfaces:**
- Produces: `fetchRandomPokemonSet(count = 6): Promise<{id: number, name: string, image: string}[]>` — used by Task 2's hook.

- [ ] **Step 1: Write the module**

```js
const POKEMON_ID_RANGE = 151

function shuffleIds(array) {
  const copy = [...array]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export async function fetchRandomPokemonSet(count = 6) {
  const allIds = Array.from({ length: POKEMON_ID_RANGE }, (_, i) => i + 1)
  const ids = shuffleIds(allIds).slice(0, count)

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
```

- [ ] **Step 2: Manual verification**

Run: `node -e "import('./src/api/pokemon.js').then(m => m.fetchRandomPokemonSet(6).then(r => console.log(r.length, r[0])))"` from `juegoreaact/` (requires network + Node with fetch, Node 18+).
Expected: logs `6 { id: <num>, name: '<string>', image: 'https://...' }`.

- [ ] **Step 3: Commit**

```bash
git add juegoreaact/src/api/pokemon.js
git commit -m "feat: add PokeAPI fetch module for random pokemon set"
```

---

### Task 2: Game-state hook

**Files:**
- Create: `juegoreaact/src/hooks/useShuffledCards.js`

**Interfaces:**
- Consumes: `fetchRandomPokemonSet(count)` from Task 1.
- Produces: `useShuffledCards(): { cards: {id,name,image}[], score: number, bestScore: number, handleCardClick: (id: number) => void }` — used by Task 6 (`App.jsx`).

- [ ] **Step 1: Write the hook**

```js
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
  const [clickedIds, setClickedIds] = useState(new Set())
  const [score, setScore] = useState(0)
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

  useEffect(() => {
    if (score > bestScore) {
      setBestScore(score)
      localStorage.setItem('bestScore', String(score))
    }
  }, [score, bestScore])

  const handleCardClick = useCallback((id) => {
    setClickedIds((prev) => {
      const alreadyClicked = prev.has(id)
      setScore(alreadyClicked ? 0 : (s) => s + 1)
      if (alreadyClicked) return new Set()
      const next = new Set(prev)
      next.add(id)
      return next
    })
    setCards((prev) => shuffleArray(prev))
  }, [])

  return { cards, score, bestScore, handleCardClick }
}
```

- [ ] **Step 2: Manual verification**

Deferred to Task 6 (requires rendering in `App.jsx` to observe behavior in browser — no test runner configured for this project).

- [ ] **Step 3: Commit**

```bash
git add juegoreaact/src/hooks/useShuffledCards.js
git commit -m "feat: add useShuffledCards game-state hook"
```

---

### Task 3: Card component

**Files:**
- Create: `juegoreaact/src/components/Card.jsx`

**Interfaces:**
- Consumes: props `{ name: string, image: string, onClick: () => void }`.
- Produces: default export `Card` — used by Task 4 (`CardGrid`).

- [ ] **Step 1: Write the component**

```jsx
export default function Card({ name, image, onClick }) {
  return (
    <button type="button" className="card" onClick={onClick}>
      <img src={image} alt={name} className="card-image" />
      <span className="card-name">{name}</span>
    </button>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add juegoreaact/src/components/Card.jsx
git commit -m "feat: add Card component"
```

---

### Task 4: CardGrid component

**Files:**
- Create: `juegoreaact/src/components/CardGrid.jsx`

**Interfaces:**
- Consumes: `Card` from Task 3; props `{ cards: {id,name,image}[], onCardClick: (id: number) => void }`.
- Produces: default export `CardGrid` — used by Task 6 (`App.jsx`).

- [ ] **Step 1: Write the component**

```jsx
import Card from './Card'

export default function CardGrid({ cards, onCardClick }) {
  return (
    <div className="card-grid">
      {cards.map((card) => (
        <Card
          key={card.id}
          name={card.name}
          image={card.image}
          onClick={() => onCardClick(card.id)}
        />
      ))}
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add juegoreaact/src/components/CardGrid.jsx
git commit -m "feat: add CardGrid component"
```

---

### Task 5: Scoreboard component

**Files:**
- Create: `juegoreaact/src/components/Scoreboard.jsx`

**Interfaces:**
- Consumes: props `{ score: number, bestScore: number }`.
- Produces: default export `Scoreboard` — used by Task 6 (`App.jsx`).

- [ ] **Step 1: Write the component**

```jsx
export default function Scoreboard({ score, bestScore }) {
  return (
    <div className="scoreboard">
      <span className="scoreboard-item">Score: {score}</span>
      <span className="scoreboard-item">Best Score: {bestScore}</span>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add juegoreaact/src/components/Scoreboard.jsx
git commit -m "feat: add Scoreboard component"
```

---

### Task 6: Wire App.jsx and style

**Files:**
- Modify: `juegoreaact/src/App.jsx` (full rewrite, replaces default Vite template)
- Modify: `juegoreaact/src/App.css` (full rewrite)

**Interfaces:**
- Consumes: `useShuffledCards` (Task 2), `Scoreboard` (Task 5), `CardGrid` (Task 4).

- [ ] **Step 1: Rewrite App.jsx**

```jsx
import { useShuffledCards } from './hooks/useShuffledCards'
import Scoreboard from './components/Scoreboard'
import CardGrid from './components/CardGrid'
import './App.css'

function App() {
  const { cards, score, bestScore, handleCardClick } = useShuffledCards()

  return (
    <main className="app">
      <h1>No repitas la carta</h1>
      <p className="subtitle">Click una carta que no hayas clickeado. Repetir una reinicia el score.</p>
      <Scoreboard score={score} bestScore={bestScore} />
      {cards.length === 0 ? (
        <p className="loading">Cargando…</p>
      ) : (
        <CardGrid cards={cards} onCardClick={handleCardClick} />
      )}
    </main>
  )
}

export default App
```

- [ ] **Step 2: Rewrite App.css**

```css
.app {
  max-width: 720px;
  margin: 0 auto;
  padding: 2rem 1rem;
  text-align: center;
  font-family: system-ui, sans-serif;
}

.subtitle {
  color: #666;
  margin-top: -0.5rem;
}

.scoreboard {
  display: flex;
  justify-content: center;
  gap: 2rem;
  font-size: 1.1rem;
  font-weight: 600;
  margin: 1.5rem 0;
}

.loading {
  margin-top: 2rem;
  color: #666;
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
}

.card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 1rem;
  border: 1px solid #ddd;
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
  font: inherit;
}

.card:hover {
  border-color: #999;
}

.card-image {
  width: 96px;
  height: 96px;
  image-rendering: pixelated;
}

.card-name {
  text-transform: capitalize;
  font-weight: 500;
}

@media (max-width: 480px) {
  .card-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
```

- [ ] **Step 3: Delete unused default-template assets**

Remove `juegoreaact/src/assets/hero.png`, `react.svg`, `vite.svg` if no longer imported anywhere (they were only used by the old `App.jsx`).

- [ ] **Step 4: Manual verification**

Run: `npm run dev` from `juegoreaact/`, open the printed local URL in a browser.
Expected: 6 Pokémon cards render on load (mount triggers fetch+shuffle); clicking an unclicked card increases Score and visibly reshuffles the grid; clicking a card already clicked this round resets Score to 0 and reshuffles; Best Score never decreases; reloading the page preserves Best Score.

- [ ] **Step 5: Commit**

```bash
git add juegoreaact/src/App.jsx juegoreaact/src/App.css
git commit -m "feat: wire pokemon memory game into App"
```

---

### Task 7: Cleanup and review (mandatory, per user instruction)

**Files:** none new — reviews Tasks 1–6's diff.

- [ ] **Step 1:** Invoke `ai-slop-cleaner` skill over the new/changed files under `juegoreaact/src/`.
- [ ] **Step 2:** Invoke `code-review` skill over the full diff since the spec commit.
- [ ] **Step 3:** Fix any confirmed findings from either pass, re-run `npm run dev` to confirm the game still works per Task 6 Step 4's expected behavior.
- [ ] **Step 4: Commit any cleanup fixes**

```bash
git add -A
git commit -m "chore: apply ai-slop-cleaner and code-review fixes"
```

## Self-Review Notes

- Spec coverage: Task 1 = `src/api/pokemon.js` section; Task 2 = `src/hooks/useShuffledCards.js` section (pure shuffle, functional updaters, separate bestScore effect, mount-in-hook); Tasks 3–5 = component sections; Task 6 = `App.jsx`/styling sections; Task 7 = mandatory post-implementation steps section. No gaps found.
- Placeholder scan: all steps contain full code, no TBD/"similar to"/"add validation" placeholders.
- Type consistency: `fetchRandomPokemonSet` return shape `{id,name,image}` matches what `useShuffledCards`, `Card`, and `CardGrid` all consume/produce consistently across tasks.
