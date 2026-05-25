const fs = require("fs");
const mongoose = require("mongoose");
const Transaction = require("../db/txnModel");

async function exportData() {
  await mongoose.connect("mongodb://127.0.0.1:27017/defiguard");

  console.log("✅ Connected to MongoDB");

  const txns = await Transaction.find({});
  const rows = [];

  // CSV header
  rows.push(["txnHash", "from", "to", "amount", "timestamp", "flagged"].join(","));

  // Loop and write rows
  for (const tx of txns) {
    rows.push([
      tx.txnHash,
      tx.from,
      tx.to,
      tx.amount,
      tx.timestamp,     // 👈 make sure this field exists in DB
      tx.flagged ? 1 : 0
    ].join(","));
  }

  fs.writeFileSync("training_data.csv", rows.join("\n"));
  console.log("📂 Exported training data -> training_data.csv");

  await mongoose.disconnect();
}

exportData();
