const mongoose = require("mongoose");
const readline = require("readline");
const Transaction = require("../db/txnModel");

async function cleanupDB() {
  await mongoose.connect("mongodb://127.0.0.1:27017/defiguard");

  console.log("✅ Connected to MongoDB");

  // Ask user confirmation before proceeding
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  rl.question("⚠️  This will delete duplicate/old transactions. Are you sure? (yes/no): ", async (answer) => {
    if (!["yes", "y"].includes(answer.toLowerCase())) {
  console.log("❌ Cleanup aborted.");
  rl.close();
  process.exit(0);
}


    console.log("🧹 Starting cleanup...");

    try {
      const allTxns = await Transaction.find().sort({ timestamp: 1 }); // oldest first
      const seen = new Map();
      const duplicates = [];

      for (const txn of allTxns) {
        if (seen.has(txn.txnHash)) {
          // mark as duplicate
          duplicates.push(txn._id);
        } else {
          seen.set(txn.txnHash, true);
        }
      }

      if (duplicates.length > 0) {
        await Transaction.deleteMany({ _id: { $in: duplicates } });
        console.log(`🗑️ Removed ${duplicates.length} duplicate transactions.`);
      } else {
        console.log("✅ No duplicates found.");
      }

      console.log("🎯 Cleanup complete. DB is now consistent.");
    } catch (err) {
      console.error("❌ Error during cleanup:", err);
    } finally {
      rl.close();
      mongoose.connection.close();
    }
  });
}

cleanupDB();
