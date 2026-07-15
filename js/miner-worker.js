self.onmessage = async function (e) {
  const { blockData, difficulty } = e.data;
  const target = "0".repeat(difficulty);

  const txData = blockData.transactions
    .map((tx) => JSON.stringify(tx))
    .join("");

  let nonce = blockData.nonce || 0;
  let hash = "";
  let hashesComputed = 0;
  const startTime = Date.now();

  while (true) {
    const data = `${blockData.index}${blockData.previousHash}${blockData.timestamp}${txData}${nonce}`;
    const msgBuffer = new TextEncoder().encode(data);
    const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    hash = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");

    hashesComputed++;

    if (hashesComputed % 5000 === 0) {
      self.postMessage({
        type: "progress",
        nonce,
        hash,
        hashesComputed,
        hashRate: Math.round(
          hashesComputed / ((Date.now() - startTime) / 1000)
        ),
      });
    }

    if (hash.startsWith(target)) {
      self.postMessage({
        type: "found",
        nonce,
        hash,
        hashesComputed,
        hashRate: Math.round(
          hashesComputed / ((Date.now() - startTime) / 1000)
        ),
      });
      return;
    }

    nonce++;
  }
};
