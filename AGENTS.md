# AGENTS.md

## Project

Browser-based P2P blockchain. Each visitor's browser is a node that mines, validates, and propagates blocks via Firebase Realtime Database relay. Vanilla HTML/CSS/JS, ES modules, no build step, no package manager.

## Files

- `index.html` — app UI
- `styles.css` — dark theme
- `script.js` — app entrypoint (imports modules, wires everything)
- `js/config.js` — Firebase config (user fills in) + mining defaults
- `js/blockchain.js` — Block, Transaction, Blockchain classes
- `js/miner.js` — Mining controller, spawns Web Worker
- `js/miner-worker.js` — Web Worker: SHA-256 PoW loop
- `js/network.js` — Firebase Realtime DB relay (peer presence, block/tx propagation)

## Run locally

Serve with any static server (modules require it — file:// won't work):

```bash
python -m http.server 8000
```

## Prerequisites

Firebase project with Realtime Database enabled. User must paste config into `js/config.js` before anything works. See README.md for full setup steps.

## Deploy

Push to `main` → GitHub Actions deploys repo root to GitHub Pages. No build artifacts.

## Gotchas

- ES modules (`type="module"`) — must be served over HTTP, not `file://`
- Web Worker (`miner-worker.js`) uses `crypto.subtle.digest` — requires secure context (HTTPS or localhost)
- Firebase config in `js/config.js` has placeholder values — app will fail silently until replaced
- Peer presence uses `onDisconnect().remove()` — Firebase must be reachable from the browser
