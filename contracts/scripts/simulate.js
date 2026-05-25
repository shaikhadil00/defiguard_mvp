// scripts/simulate.js
const { ethers } = require("hardhat");

async function main() {
  const [sender, legit1, legit2, mix1, mix2, ...recipients] = await ethers.getSigners();

  // Attach to deployed contract
  const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; // update if redeployed
  const DeFiGuard = await ethers.getContractFactory("DeFiGuard");
  const defiGuard = await DeFiGuard.attach(contractAddress);

  console.log("🎯 Simulating normal + suspicious transactions...");

  /** ---------------------------
   * ✅ 1. Normal transactions
   * -------------------------- */
  const normalTxns = [
    { to: legit1.address, amount: 1000, tag: "normal_1" },
    { to: legit2.address, amount: 2000, tag: "normal_2" },
  ];

  for (let t of normalTxns) {
    const tx = await defiGuard.connect(sender).monitorTransaction(
      t.to,
      t.amount,
      ethers.utils.formatBytes32String(t.tag)
    );
    await tx.wait();
    console.log(`✅ Normal txn -> ${t.to} amount=${t.amount}`);
  }

  /** ---------------------------
   * 🚨 2. Smurfing (many small txns)
   * -------------------------- */
  for (let i = 0; i < 5; i++) {
    const to = recipients[i].address;
    const amount = 40 + i; // small amounts < 200
    const tag = `smurfing_${i + 1}`;
    const tx = await defiGuard.connect(sender).monitorTransaction(
      to,
      amount,
      ethers.utils.formatBytes32String(tag)
    );
    await tx.wait();
    console.log(`🚨 Smurfing txn -> ${to} amount=${amount}`);
  }

  /** ---------------------------
   * 🔁 3. Circular transfers (A -> B, B -> A)
   * -------------------------- */
  const circular1 = await defiGuard.connect(sender).monitorTransaction(
    legit1.address,
    300,
    ethers.utils.formatBytes32String("circular_1")
  );
  await circular1.wait();

  const circular2 = await defiGuard.connect(legit1).monitorTransaction(
    sender.address,
    300,
    ethers.utils.formatBytes32String("circular_2")
  );
  await circular2.wait();

  console.log(`🔁 Circular transfers created between ${sender.address} ↔ ${legit1.address}`);

  /** ---------------------------
   * ⚡ 4. High-frequency burst
   * -------------------------- */
  for (let i = 0; i < 5; i++) {
    const burstTx = await defiGuard.connect(sender).monitorTransaction(
      legit2.address,
      20,
      ethers.utils.formatBytes32String(`burst_${i + 1}`)
    );
    await burstTx.wait();
  }
  console.log(`⚡ High-frequency burst of txns sent to ${legit2.address}`);

  /** ---------------------------
   * 🌀 5. Mixing pattern (funds split + rejoined)
   * -------------------------- */
  const mixTx1 = await defiGuard.connect(sender).monitorTransaction(
    mix1.address,
    500,
    ethers.utils.formatBytes32String("mix_split_1")
  );
  await mixTx1.wait();

  const mixTx2 = await defiGuard.connect(sender).monitorTransaction(
    mix2.address,
    500,
    ethers.utils.formatBytes32String("mix_split_2")
  );
  await mixTx2.wait();

  const mixRejoin = await defiGuard.connect(mix1).monitorTransaction(
    legit1.address,
    500,
    ethers.utils.formatBytes32String("mix_rejoin")
  );
  await mixRejoin.wait();

  console.log(`🌀 Mixing pattern simulated: split → ${mix1.address}, ${mix2.address} → rejoin to ${legit1.address}`);

  console.log("🎉 Done simulating transactions.");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("❌ Error in simulate:", err);
    process.exit(1);
  });
