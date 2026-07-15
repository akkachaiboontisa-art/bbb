import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getDatabase,
  ref,
  set,
  onValue,
  onDisconnect,
  remove,
  push,
  get,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import {
  FIREBASE_CONFIG,
  PEER_ID,
  HEARTBEAT_INTERVAL,
} from "./config.js";
import { Block, Transaction } from "./blockchain.js";

export class Network {
  constructor(blockchain) {
    this.blockchain = blockchain;
    this.db = null;
    this.peers = {};
    this.connected = false;
    this.onPeerCountChanged = null;
    this.onLog = null;
    this._peerInterval = null;
    this._processingBlocks = false;
    this._processingTxs = false;
  }

  connect() {
    const app = initializeApp(FIREBASE_CONFIG);
    this.db = getDatabase(app);
    this.connected = true;

    this._registerPresence();
    this._listenPeers();
    this._listenBlocks();
    this._listenTransactions();

    this._log("Connected to network", "success");
  }

  _log(message, type = "info") {
    if (this.onLog) this.onLog(message, type);
  }

  _registerPresence() {
    const peerRef = ref(this.db, `peers/${PEER_ID}`);
    set(peerRef, { id: PEER_ID, joinedAt: Date.now() });
    onDisconnect(peerRef).remove();

    this._peerInterval = setInterval(() => {
      if (this.db) {
        set(ref(this.db, `peers/${PEER_ID}/lastSeen`), Date.now());
      }
    }, HEARTBEAT_INTERVAL);
  }

  _listenPeers() {
    const peersRef = ref(this.db, "peers");
    onValue(peersRef, (snap) => {
      const data = snap.val() || {};
      this.peers = data;
      const count = Object.keys(data).length;
      if (this.onPeerCountChanged) this.onPeerCountChanged(count, data);
    });
  }

  _listenBlocks() {
    const blocksRef = ref(this.db, "blocks");
    onValue(blocksRef, (snap) => {
      if (this._processingBlocks) return;
      const data = snap.val();
      if (!data) return;

      const blocks = Object.values(data);
      if (blocks.length <= this.blockchain.chain.length) return;

      this._processingBlocks = true;
      const sorted = blocks.sort((a, b) => a.index - b.index);

      const replaced = this.blockchain.replaceChain(sorted);
      if (replaced) {
        this._log(
          `Chain replaced from network (${sorted.length} blocks)`,
          "success"
        );
      } else {
        this._processIncomingBlocks(sorted).finally(() => {
          this._processingBlocks = false;
        });
        return;
      }
      this._processingBlocks = false;
    });
  }

  async _processIncomingBlocks(sorted) {
    for (const blockData of sorted) {
      if (blockData.index > this.blockchain.getLatestBlock().index) {
        const block = Block.fromJSON(blockData);
        const added = await this.blockchain.addBlock(block);
        if (added) {
          this._log(`Block #${block.index} received from network`, "info");
        }
      }
    }
  }

  _listenTransactions() {
    const txRef = ref(this.db, "mempool");
    onValue(txRef, (snap) => {
      if (this._processingTxs) return;
      const data = snap.val();
      if (!data) return;

      this._processingTxs = true;
      const txs = Object.values(data);

      this._processIncomingTxs(txs).finally(() => {
        this._processingTxs = false;
      });
    });
  }

  async _processIncomingTxs(txs) {
    for (const txData of txs) {
      const tx = Transaction.fromJSON(txData);
      const added = await this.blockchain.addTransaction(tx);
      if (added) {
        this._log(
          `Transaction ${tx.hash.slice(0, 8)}... received from network`,
          "info"
        );
      }
    }
  }

  async broadcastBlock(block) {
    if (!this.db) return;
    const blockData = block.toJSON();
    await set(ref(this.db, `blocks/${block.hash}`), blockData);
    await set(ref(this.db, "chainLength"), this.blockchain.chain.length);
  }

  async broadcastTransaction(transaction) {
    if (!this.db) return;
    const txData = transaction.toJSON ? transaction.toJSON() : transaction;
    await push(ref(this.db, "mempool"), txData);
  }

  getPeerList() {
    return Object.keys(this.peers).filter((id) => id !== PEER_ID);
  }

  getPeerCount() {
    return Object.keys(this.peers).length;
  }

  destroy() {
    if (this._peerInterval) clearInterval(this._peerInterval);
    if (this.db) {
      remove(ref(this.db, `peers/${PEER_ID}`));
    }
    this.connected = false;
  }
}
