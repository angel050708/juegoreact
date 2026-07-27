# Pokémon "No repitas la carta" — Design Spec

Date: 2026-07-27

## Purpose

Juego de cartas estilo Scrimba "no repitas la carta": 6 cartas muestran pokémon
random (imagen + nombre) obtenidos de PokéAPI. Click en una carta suma punto y
reordena todas las cartas; click en una carta ya clickeada en la ronda actual
reinicia el score y actualiza Best Score si corresponde. Best Score persiste en
localStorage entre recargas.

## Scope

- Proyecto ya scaffolded: Vite + React 19 en `juegoreaact/` (default template sin
  tocar). Se reemplaza `App.jsx` y se agregan componentes/hooks/api nuevos.
- Fuente de datos: PokéAPI (`https://pokeapi.co/api/v2/pokemon/{id}`), sin API
  key. IDs random en rango 1–151 (primera generación), sin repetidos dentro del
  mismo set de 6.
- Fuera de alcance: routing, temas, sonido, animaciones complejas, tests
  automatizados, backend propio.

## Architecture

```
src/
  api/
    pokemon.js          fetchRandomPokemonSet(count) -> Promise<Card[]>
  hooks/
    useShuffledCards.js  estado del juego completo
  components/
    Card.jsx             presentacional
    CardGrid.jsx          mapea cards -> Card
    Scoreboard.jsx        score actual + best score
  App.jsx                 orquesta hook + componentes
```

### `src/api/pokemon.js`

`fetchRandomPokemonSet(count = 6)`:
- Genera `count` ids únicos random en [1, 151]: baraja (Fisher-Yates) el array
  `[1..151]` completo y toma los primeros `count` — garantiza unicidad sin
  retries.
- `Promise.all` de `fetch(`https://pokeapi.co/api/v2/pokemon/${id}`)`.
- Mapea cada respuesta a `{ id, name, image }` donde `image =
  data.sprites.front_default`.
- Sin retry/error boundary (fuera de alcance: red asumida disponible, es demo).

### `src/hooks/useShuffledCards.js`

Estado:
- `cards` — array de 6 `{id, name, image}` (orden actual mostrado).
- `clickedIds` — Set de ids clickeados en la ronda actual.
- `score` — número, cartas correctas clickeadas en la ronda actual.
- `bestScore` — número, inicializado leyendo `localStorage.getItem('bestScore')`
  (0 si no existe).

Funciones internas:
- `shuffleArray(cardsArray)` — función PURA: Fisher-Yates sobre una copia,
  devuelve el array barajado. No toca estado.

Funciones expuestas:
- `handleCardClick(id)` — usa `setState` funcional (updater callbacks) puros
  (sin side effects dentro de los updaters), evitando stale closures:
  - Si `clickedIds` (actual, vía `setClickedIds(prev => ...)`) incluye `id`:
    `setScore(0)`, `setClickedIds(new Set())` (pierde la ronda).
  - Si no: `setScore(s => s + 1)`, `setClickedIds(prev => new Set(prev).add(id))`.
  - En ambos casos, al final: `setCards(prev => shuffleArray(prev))` (mismo
    comportamiento en acierto o fallo, cumpliendo "reorder cada click").

Init de `bestScore`: `Number(localStorage.getItem('bestScore')) || 0` —
cubre tanto `null` (no existe) como valor string, siempre comparado/guardado
como número.

Un `useEffect` separado, con dependencia `[score]`, se encarga del side effect
de "nuevo récord": si `score > bestScore`, hace `setBestScore(score)` y
`localStorage.setItem('bestScore', String(score))`. Esto mantiene los updaters
de `handleCardClick` puros y separa la lógica de click de la lógica de
persistencia.

Efecto de carga inicial: el `useEffect` vive DENTRO del hook (no en `App`),
para que toda la lógica del juego quede encapsulada en un solo lugar. Al
montar, llama `fetchRandomPokemonSet(6)`, aplica `shuffleArray(...)` sobre el
resultado y guarda eso en `cards` — cumpliendo literalmente "invoca la función
de reorder en el mount" con la misma función pura usada en cada click.

### `src/components/Card.jsx`

Props: `{ name, image, onClick }`. Renderiza `<button>` con `<img>` + nombre.
Sin estado propio.

### `src/components/CardGrid.jsx`

Props: `{ cards, onCardClick }`. `cards.map` → `<Card key={id} .../>`.

### `src/components/Scoreboard.jsx`

Props: `{ score, bestScore }`. Dos números lado a lado, texto simple.

### `App.jsx`

Usa `useShuffledCards()`, renderiza `<Scoreboard>` + `<CardGrid>`. Loading state
simple (texto "Cargando…") mientras `cards` está vacío tras mount.

## Data flow

1. Mount → hook dispara fetch → PokéAPI → cards seteadas (ya shuffled).
2. Usuario click en Card → `handleCardClick(id)` → actualiza
   score/bestScore/clickedIds → shuffle(cards) → re-render.
3. bestScore también escribe a localStorage en cada mejora.

## Error handling

No hay manejo de errores de red explícito (fuera de alcance — demo simple,
PokéAPI pública estable). Si `fetch` falla, la promesa rechaza y queda sin
manejar; aceptable para este alcance.

## Styling

Diseño simple: grid de 6 tarjetas, tipografía clara, sin gradientes/sombras
pesadas. Se define en fase de implementación usando skills `frontend-design` y
`ui-ux-pro-max`, validado luego con `web-design-guidelines`.

## Testing

No se agregan tests automatizados (fuera de alcance, proyecto demo). Se
verifica manualmente: mount carga 6 cartas, click acierto sube score y reordena,
click en carta repetida resetea score, bestScore sobrevive a recarga de página.

## Post-implementation steps (mandatory, per user instruction)

1. `ai-slop-cleaner` sobre el código generado.
2. `code-review` sobre el diff final.
Ambos deben pasar sin hallazgos críticos antes de considerar la tarea terminada.
