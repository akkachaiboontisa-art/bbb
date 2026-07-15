import { Block } from "./blockchain.js";

export class Miner {
  constructor(blockchain) {
    this.blockchain = blockchain;
    this.worker = null;
    this.isMining = false;
    this.currentBlock = null;
    this.onProgress = null;
    this.onBlockMined = null;
    this.onMiningStart = null;
    this.onMiningStop = null;
  }

  async startMining(minerAddress, difficulty) {
    if (this.isMining) return;

    this.blockchain.difficulty = difficulty;
    this.currentBlock = await this.blockchain.mineBlock(minerAddress);

    const blockData = {
      index: this.currentBlock.index,
      previousHash: this.currentBlock.previousHash,
      timestamp: this.currentBlock.timestamp,
      nonce: this.currentBlock.nonce,
      transactions: this.currentBlock.transactions.map((tx) =>
        tx.toJSON ? tx.toJSON() : tx
      ),
    };

    this.isMining = true;
    this.worker = new Worker("./js/miner-worker.js", { type: "module" });

    this.worker.onmessage = async (e) => {
      const msg = e.data;
      if (msg.type === "progress") {
        if (this.onProgress) {
          this.onProgress({
            nonce: msg.nonce,
            hash: msg.hash,
            hashRate: msg.hashRate,
            hashesComputed: msg.hashesComputed,
          });
        }
      } else if (msg.type === "found") {
        this.currentBlock.nonce = msg.nonce;
        this.currentBlock.hash = msg.hash;
        this.isMining = false;
        this.worker.terminate();
        this.worker = null;

        const added = await this.blockchain.addBlock(this.currentBlock);
        if (added && this.onBlockMined) {
          this.onBlockMined(this.currentBlock, msg);
        }
        this.currentBlock = null;
      }
    };

    this.worker.onerror = (err) => {
      console.error("Miner worker error:", err);
      this.stopMining();
    };

    this.worker.postMessage({ blockData, difficulty });
    if (this.onMiningStart) this.onMiningStart();
  }

  stopMining() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.isMining = false;
    this.currentBlock = null;
    if (this.onMiningStop) this.onMiningStop();
  }
}
