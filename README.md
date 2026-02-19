# Chess Dashboard (Prototype)

A local prototype dashboard that uses the Chess.com public API to search for players, favorite them, inspect recent games, replay moves and view a short-term rating trend.

Features

- Search Chess.com username
- Favorite users (stored in localStorage)
- Fetch and show the last 20 games for a player
- Wins / losses / draws summary
- Click a game to open a modal with move replay (simple Unicode board) and the PGN
- A small rating trend chart based on ratings found in recent games

Limitations & notes

- This prototype uses a backend proxy (`server/index.js`) to avoid CORS and to aggregate archives. It does not run engine evaluations — integrating Stockfish (WASM) would be the next step to rate move quality.
- Historical charts are constructed from recent game ratings included in each game record. For richer daily history you'd fetch archives over a longer time window.

Run locally

1. Install Node.js (includes npm)

- Download from: https://nodejs.org/
- Recommended: Node 18+.

2. Open this project folder in any terminal (macOS Terminal, Windows PowerShell/cmd, Linux shell).

3. Install dependencies (choose one):

`npm`:

```sh
npm install
```

`pnpm`:

```sh
pnpm install
```

`yarn`:

```sh
yarn install
```

4. Build once:

```sh
npm run build
```

5. Start the local server:

```sh
npm run dev
```

6. Open http://localhost:3000 in your browser.

Optional dev modes

- `npm run build:watch` rebuilds client assets as files change.

API base URL

- The frontend uses `/api` (same origin) by default.

Next steps (optional)

- Add Stockfish WASM to compute per-move evaluations and show centipawn graph.
- Add authentication / persistent favorites (backend DB).
- Improve UI with a proper chessboard library.
