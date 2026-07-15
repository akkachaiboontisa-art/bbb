# P2P Blockchain

A browser-based peer-to-peer blockchain network. Every visitor is a node that mines, validates, and propagates blocks in real time.

## How it works

- Each browser generates a unique peer ID and connects to the network via Firebase Realtime Database (acts as the relay layer)
- Users mine blocks using SHA-256 proof-of-work in a Web Worker
- Blocks and transactions propagate to all connected peers in real time
- The longest valid chain always wins

## Setup (Firebase)

You need a free Firebase project to power the peer-to-peer relay.

### 1. Create a Firebase project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **Add project** → name it anything → disable Google Analytics (optional) → Create

### 2. Enable Realtime Database

1. In the left sidebar, click **Realtime Database**
2. Click **Create Database**
3. Choose a region (closest to you) → Start in **test mode**
4. Once created, click the **Rules** tab and set:

```json
{
  "rules": {
    ".read": true,
    ".write": true
  }
}
```

> **Note:** These rules allow anyone to read/write. This is fine for a demo. For production, add authentication.

### 3. Get your Firebase config

1. Click the gear icon (⚙) → **Project settings**
2. Scroll to **Your apps** → click the web icon (`</>`)
3. Register the app (name doesn't matter)
4. Copy the `firebaseConfig` object values

### 4. Update the config

Open `js/config.js` and replace the placeholder values:

```js
export const FIREBASE_CONFIG = {
  apiKey: "your-actual-api-key",
  authDomain: "your-project.firebaseapp.com",
  databaseURL: "https://your-project-default-rtdb.firebaseio.com",
  projectId: "your-project",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "your-sender-id",
  appId: "your-app-id"
};
```

### 5. Run locally

```bash
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) in multiple browser tabs. Each tab is a node.

### 6. Deploy to GitHub Pages

```bash
git add .
git commit -m "P2P blockchain app"
git push origin main
```

GitHub Actions will deploy automatically. Open the deployed URL in multiple devices/browsers to see the network in action.

## Usage

- **Mine:** Set difficulty (1-8) and click Start Mining. Your browser computes SHA-256 hashes until a valid nonce is found.
- **Send transaction:** Select a peer and amount, click Send. The transaction enters the mempool and will be included in the next mined block.
- **Watch the chain:** New blocks appear in the Blockchain panel with hash, transactions, and miner info.
- **Event log:** Shows all network activity in real time.

## Architecture

```
Browser A ←→ Firebase Realtime DB ←→ Browser B
  (miner)       (relay layer)        (miner)
```

- **No server required** — Firebase handles peer discovery and message relay
- **No build step** — vanilla HTML/CSS/JS with ES modules
- **Mining** — SHA-256 proof-of-work runs in a Web Worker (doesn't block UI)

## Files

| File | Purpose |
|---|---|
| `index.html` | App UI |
| `styles.css` | Dark theme styles |
| `script.js` | App entrypoint, wires modules together |
| `js/config.js` | Firebase config + mining defaults |
| `js/blockchain.js` | Block, Transaction, Blockchain classes |
| `js/miner.js` | Mining controller (spawns Web Worker) |
| `js/miner-worker.js` | Web Worker: SHA-256 PoW loop |
| `js/network.js` | Firebase Realtime DB peer communication |
