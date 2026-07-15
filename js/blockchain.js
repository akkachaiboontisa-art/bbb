import { MINING_REWARD } from "./config.js";

async function sha256(message) {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export class Transaction {
  constructor({ from, to, amount, timestamp, hash }) {
    this.from = from;
    this.to = to;
    this.amount = amount;
    this.timestamp = timestamp || Date.now();
    this.hash = hash || null;
  }

  async computeHash() {
    const data = `${this.from}${this.to}${this.amount}${this.timestamp}`;
    this.hash = await sha256(data);
    return this.hash;
  }

  isReward() {
    return this.from === "network";
  }

  toJSON() {
    return {
      from: this.from,
      to: this.to,
      amount: this.amount,
      timestamp: this.timestamp,
      hash: this.hash,
    };
  }

  static fromJSON(data) {
    const tx = new Transaction(data);
    return tx;
  }
}

export class Block {
  constructor({ index, transactions, previousHash, nonce, timestamp, hash }) {
    this.index = index;
    this.transactions = transactions || [];
    this.previousHash = previousHash;
    this.nonce = nonce || 0;
    this.timestamp = timestamp || Date.now();
    this.hash = hash || null;
  }

  async computeHash() {
    const txData = this.transactions
      .map((tx) => JSON.stringify(tx.toJSON ? tx.toJSON() : tx))
      .join("");
    const data = `${this.index}${this.previousHash}${this.timestamp}${txData}${this.nonce}`;
    return sha256(data);
  }

  toJSON() {
    return {
      index: this.index,
      transactions: this.transactions.map((tx) =>
        tx.toJSON ? tx.toJSON() : tx
      ),
      previousHash: this.previousHash,
      nonce: this.nonce,
      timestamp: this.timestamp,
      hash: this.hash,
    };
  }

  static fromJSON(data) {
    const block = new Block({
      index: data.index,
      transactions: data.transactions.map((tx) => Transaction.fromJSON(tx)),
      previousHash: data.previousHash,
      nonce: data.nonce,
      timestamp: data.timestamp,
      hash: data.hash,
    });
    return block;
  }
}

export class Blockchain {
  constructor() {
    this.chain = [];
    this.mempool = [];
    this.difficulty = 4;
    this.onBlockAdded = null;
    this.onMempoolChanged = null;
  }

  async createGenesisBlock() {
    const genesis = new Block({
      index: 0,
      transactions: [],
      previousHash: "0".repeat(64),
    });
    genesis.hash = await genesis.computeHash();
    this.chain.push(genesis);
    return genesis;
  }

  getLatestBlock() {
    return this.chain[this.chain.length - 1];
  }

  async addTransaction(transaction) {
    if (!transaction.hash) {
      await transaction.computeHash();
    }
    const exists = this.mempool.some((tx) => tx.hash === transaction.hash);
    if (exists) return false;
    this.mempool.push(transaction);
    if (this.onMempoolChanged) this.onMempoolChanged(this.mempool);
    return true;
  }

  async mineBlock(minerAddress) {
    const rewardTx = new Transaction({
      from: "network",
      to: minerAddress,
      amount: MINING_REWARD,
    });
    await rewardTx.computeHash();

    const pendingTxs = [...this.mempool, rewardTx];
    const latest = this.getLatestBlock();

    const newBlock = new Block({
      index: latest.index + 1,
      transactions: pendingTxs,
      previousHash: latest.hash,
    });

    return newBlock;
  }

  async addBlock(newBlock) {
    const expectedHash = await newBlock.computeHash();
    if (newBlock.hash !== expectedHash) return false;
    if (!newBlock.hash.startsWith("0".repeat(this.difficulty))) return false;

    const latest = this.getLatestBlock();
    if (newBlock.previousHash !== latest.hash) return false;
    if (newBlock.index !== latest.index + 1) return false;

    this.chain.push(newBlock);

    const minedTxHashes = newBlock.transactions.map((tx) => tx.hash);
    this.mempool = this.mempool.filter(
      (tx) => !minedTxHashes.includes(tx.hash)
    );

    if (this.onBlockAdded) this.onBlockAdded(newBlock);
    if (this.onMempoolChanged) this.onMempoolChanged(this.mempool);
    return true;
  }

  replaceChain(newChainData) {
    const incomingLength = newChainData.length;
    if (incomingLength <= this.chain.length) return false;

    const incoming = newChainData.map((b) => Block.fromJSON(b));
    for (let i = 1; i < incoming.length; i++) {
      const block = incoming[i];
      const prev = incoming[i - 1];
      if (block.previousHash !== prev.hash) return false;
    }

    this.chain = incoming;
    if (this.onBlockAdded) {
      for (const block of incoming.slice(1)) {
        if (this.onBlockAdded) this.onBlockAdded(block);
      }
    }
    return true;
  }

  isChainValid() {
    for (let i = 1; i < this.chain.length; i++) {
      const current = this.chain[i];
      const previous = this.chain[i - 1];
      if (current.previousHash !== previous.hash) return false;
    }
    return true;
  }

  getBalance(peerId) {
    let balance = 0;
    for (const block of this.chain) {
      for (const tx of block.transactions) {
        if (tx.to === peerId) balance += tx.amount;
        if (tx.from === peerId) balance -= tx.amount;
      }
    }
    return balance;
  }

  toJSON() {
    return this.chain.map((b) => b.toJSON());
  }
}
