const { ethers } = require("hardhat");
const mongoose = require("mongoose");
const Transaction = require("../db/txnModel");

async function main() {
  // Connect DB
  await mongoose.connect("mongodb://127.0.0.1:27017/defiguard");
  console.log("✅ Connected to MongoDB");

  const [deployer] = await ethers.getSigners();
  const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; // update if redeployed
  const DeFiGuard = await ethers.getContractFactory("DeFiGuard");
  const defiGuard = await DeFiGuard.attach(contractAddress);

  console.log("👤 Using account:", deployer.address);
  console.log("🔍 Watching DeFiGuard at:", contractAddress);

  // Listen for TransactionMonitored
  defiGuard.on("TransactionMonitored", async (from, to, amount, txnHash) => {
    console.log("📡 New TransactionMonitored Event:");
    console.log("   From:", from);
    console.log("   To:", to);
    console.log("   Amount:", amount.toString());
    console.log("   TxnHash:", txnHash);
    console.log("----------------------------------------");

    // Save into Mongo
    const txn = new Transaction({
      from,
      to,
      amount: amount.toString(),
      txnHash,
      timestamp: new Date(),
    });
    await txn.save();
    console.log("💾 Transaction saved to DB");

    // ---- Auto Detection ----
    let flagged = false;
    let reason = "";
    let riskScore = 0;

    // Example rule: suspicious if amount < 200
    if (parseInt(amount.toString()) < 200) {
      flagged = true;
      reason = "Multiple small transfers (possible smurfing)";
      riskScore = 70;
    }

    // Example rule: circular transfer detection (from == to)
    if (from.toLowerCase() === to.toLowerCase()) {
      flagged = true;
      reason = "Circular self-transfer";
      riskScore = 90;
    }

    if (flagged) {
      await Transaction.updateOne(
        { _id: txn._id },
        { flagged: true, reason, riskScore }
      );
      console.log(`🚨 Flagged suspicious txn! Reason: ${reason}, Score: ${riskScore}`);
    } else {
      console.log("✅ Marked as normal transaction");
    }
  });

  console.log("⏳ Watcher running with auto-detection...");
  process.stdin.resume();
}

main()
  .then(() => console.log("✅ Interact script started"))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });
