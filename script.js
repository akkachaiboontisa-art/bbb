import { Blockchain, Transaction } from "./js/blockchain.js";
import { Miner } from "./js/miner.js";
import { Network } from "./js/network.js";
import { PEER_ID, DEFAULT_DIFFICULTY } from "./js/config.js";

const blockchain = new Blockchain();
const miner = new Miner(blockchain);
let network = null;

const DOM = {
  peerCount: document.getElementById("peerCount"),
  nodeId: document.getElementById("nodeId"),
  difficulty: document.getElementById("difficulty"),
  difficultyVal: document.getElementById("difficultyVal"),
  minerAddress: document.getElementById("minerAddress"),
  startMining: document.getElementById("startMining"),
  stopMining: document.getElementById("stopMining"),
  miningStatus: document.getElementById("miningStatus"),
  hashRate: document.getElementById("hashRate"),
  currentNonce: document.getElementById("currentNonce"),
  currentHash: document.getElementById("currentHash"),
  txTo: document.getElementById("txTo"),
  txAmount: document.getElementById("txAmount"),
  balance: document.getElementById("balance"),
  sendTx: document.getElementById("sendTx"),
  mempoolList: document.getElementById("mempoolList"),
  mempoolCount: document.getElementById("mempoolCount"),
  chainList: document.getElementById("chainList"),
  chainLength: document.getElementById("chainLength"),
  eventLog: document.getElementById("eventLog"),
};

function log(message, type = "info") {
  const entry = document.createElement("div");
  entry.className = "log-entry";
  const time = new Date().toLocaleTimeString();
  entry.innerHTML = `<span class="log-time">${time}</span><span class="log-msg ${type}">${message}</span>`;
  DOM.eventLog.prepend(entry);
  if (DOM.eventLog.children.length > 100) {
    DOM.eventLog.lastChild.remove();
  }
}

function updateBalance() {
  const balance = blockchain.getBalance(PEER_ID);
  DOM.balance.textContent = balance;
}

function updatePeerSelect() {
  if (!network) return;
  const peers = network.getPeerList();
  const current = DOM.txTo.value;
  DOM.txTo.innerHTML = '<option value="">-- select peer --</option>';
  for (const peerId of peers) {
    const opt = document.createElement("option");
    opt.value = peerId;
    opt.textContent = peerId;
    DOM.txTo.appendChild(opt);
  }
  if (peers.includes(current)) DOM.txTo.value = current;
}

function renderChain() {
  DOM.chainLength.textContent = blockchain.chain.length;
  DOM.chainList.innerHTML = "";

  if (blockchain.chain.length === 0) {
    DOM.chainList.innerHTML = '<div class="empty-state">No blocks yet</div>';
    return;
  }

  for (let i = blockchain.chain.length - 1; i >= 0; i--) {
    const block = blockchain.chain[i];
    const card = document.createElement("div");
    card.className = "block-card";
    const time = new Date(block.timestamp).toLocaleTimeString();
    const txCount = block.transactions.length;
    const rewardTx = block.transactions.find((tx) => tx.from === "network");
    const miner = rewardTx ? rewardTx.to : "unknown";

    card.innerHTML = `
      <div class="block-header">
        <span class="block-index">Block #${block.index}</span>
        <span class="block-time">${time} | mined by ${miner.slice(0, 12)}...</span>
      </div>
      <div class="block-hash"><strong>Hash:</strong> ${block.hash}</div>
      <div class="block-hash"><strong>Prev:</strong> ${block.previousHash}</div>
      <div class="block-txns">${txCount} transaction${txCount !== 1 ? "s" : ""}</div>
    `;
    DOM.chainList.appendChild(card);
  }
}

function renderMempool() {
  DOM.mempoolCount.textContent = blockchain.mempool.length;
  DOM.mempoolList.innerHTML = "";

  if (blockchain.mempool.length === 0) {
    DOM.mempoolList.innerHTML =
      '<div class="empty-state">No pending transactions</div>';
    return;
  }

  for (const tx of blockchain.mempool) {
    const item = document.createElement("div");
    item.className = "tx-item";
    item.innerHTML = `
      <span class="tx-from">${tx.from.slice(0, 12)}...</span>
      <span>→</span>
      <span class="tx-to">${tx.to.slice(0, 12)}...</span>
      <span class="tx-amount">${tx.amount}</span>
      <span class="tx-hash">${tx.hash.slice(0, 10)}...</span>
    `;
    DOM.mempoolList.appendChild(item);
  }
}

async function handleSendTx() {
  const to = DOM.txTo.value;
  const amount = parseInt(DOM.txAmount.value, 10);

  if (!to) {
    log("Select a peer to send to", "warn");
    return;
  }
  if (!amount || amount <= 0) {
    log("Enter a valid amount", "warn");
    return;
  }

  const balance = blockchain.getBalance(PEER_ID);
  if (balance < amount) {
    log(
      `Insufficient balance: have ${balance}, need ${amount}`,
      "error"
    );
    return;
  }

  const tx = new Transaction({ from: PEER_ID, to, amount });
  await tx.computeHash();
  await blockchain.addTransaction(tx);

  if (network) {
    await network.broadcastTransaction(tx);
  }

  log(`Sent ${amount} to ${to.slice(0, 12)}...`, "success");
  renderMempool();
  updateBalance();
}

blockchain.onBlockAdded = async (block) => {
  renderChain();
  updateBalance();
  if (network) {
    await network.broadcastBlock(block);
  }
};

blockchain.onMempoolChanged = () => {
  renderMempool();
  updatePeerSelect();
};

miner.onProgress = (data) => {
  DOM.hashRate.textContent = `${data.hashRate.toLocaleString()} H/s`;
  DOM.currentNonce.textContent = `Nonce: ${data.nonce.toLocaleString()}`;
  DOM.currentHash.textContent = data.hash;
};

miner.onBlockMined = (block, stats) => {
  log(
    `Block #${block.index} mined! Hash: ${block.hash.slice(0, 16)}... (${stats.hashesComputed.toLocaleString()} hashes, ${stats.hashRate.toLocaleString()} H/s)`,
    "success"
  );
  DOM.miningStatus.classList.add("hidden");
  DOM.startMining.disabled = false;
  DOM.stopMining.disabled = true;
  renderChain();
  updateBalance();
};

miner.onMiningStart = () => {
  DOM.miningStatus.classList.remove("hidden");
  DOM.startMining.disabled = true;
  DOM.stopMining.disabled = false;
  log(`Mining started (difficulty: ${blockchain.difficulty})`, "info");
};

miner.onMiningStop = () => {
  DOM.miningStatus.classList.add("hidden");
  DOM.startMining.disabled = false;
  DOM.stopMining.disabled = true;
  log("Mining stopped", "warn");
};

DOM.startMining.addEventListener("click", () => {
  const difficulty = parseInt(DOM.difficulty.value, 10);
  miner.startMining(PEER_ID, difficulty);
});

DOM.stopMining.addEventListener("click", () => {
  miner.stopMining();
});

DOM.sendTx.addEventListener("click", handleSendTx);

DOM.difficulty.addEventListener("input", () => {
  DOM.difficultyVal.textContent = DOM.difficulty.value;
});

async function init() {
  DOM.nodeId.textContent = `Node: ${PEER_ID.slice(0, 12)}...`;
  DOM.minerAddress.textContent = PEER_ID;

  await blockchain.createGenesisBlock();
  renderChain();
  renderMempool();
  updateBalance();

  try {
    network = new Network(blockchain);

    network.onPeerCountChanged = (count) => {
      DOM.peerCount.textContent = `Peers: ${count}`;
      updatePeerSelect();
    };

    network.onLog = (message, type) => {
      log(message, type);
    };

    network.connect();
    log(`Node started: ${PEER_ID}`, "success");
  } catch (err) {
    log(
      `Failed to connect: ${err.message}. Check Firebase config in js/config.js`,
      "error"
    );
  }
}

init();
