const mongoose = require("mongoose");
const Transaction = require("../db/txnModel");
const { execSync } = require("child_process");
const path = require("path");

async function main() {
  await mongoose.connect("mongodb://127.0.0.1:27017/defiguard");
  console.log("✅ Connected to MongoDB");

  // ✅ Reset all transactions to baseline before re-checking
  await Transaction.updateMany(
    {},
    {
      $set: {
        flagged: false,
        reason: "Normal transaction",
        riskScore: 0,
        status: "✅ normal",
        mlPrediction: null,
        mlRiskScore: 0
      }
    }
  );
  console.log("🔄 Reset all transactions to baseline");

  const txns = await Transaction.find({});
  console.log(`📊 Loaded ${txns.length} transactions`);

  // =========================
  // RULE 1: Multiple small transfers (Smurfing)
  // =========================
  const groupedBySender = {};
  for (const t of txns) {
    if (!groupedBySender[t.from]) groupedBySender[t.from] = [];
    groupedBySender[t.from].push(t);
  }

  for (const sender in groupedBySender) {
    const smallTxns = groupedBySender[sender].filter(tx => parseInt(tx.amount) < 200);
    if (smallTxns.length >= 3) {
      for (const s of smallTxns) {
        await flagTxn(s._id, "Multiple small transfers (possible smurfing)", 40);
      }
    }
  }

  // =========================
  // RULE 2: Circular transfers
  // =========================
  for (let i = 0; i < txns.length; i++) {
    for (let j = i + 1; j < txns.length; j++) {
      const t1 = txns[i];
      const t2 = txns[j];

      if (t1.from === t2.to && t1.to === t2.from) {
        await flagTxn(t1._id, "Circular transfer detected", 50);
        await flagTxn(t2._id, "Circular transfer detected", 50);
      }
    }
  }

  // =========================
  // RULE 3: High-frequency transactions
  // =========================
  const sorted = [...txns].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];

    const timeDiff = new Date(curr.timestamp) - new Date(prev.timestamp);

    if (curr.from === prev.from && timeDiff < 10000) {
      await flagTxn(curr._id, "High-frequency transactions", 25);
      await flagTxn(prev._id, "High-frequency transactions", 25);
    }
  }

  // =========================
  // RULE 4: Unusual amount deviation
  // =========================
  const amounts = txns.map(tx => parseInt(tx.amount));
  const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;

  const stdev = Math.sqrt(
    amounts.map(a => (a - avg) ** 2).reduce((a, b) => a + b, 0) / amounts.length
  );

  for (const t of txns) {
    if (Math.abs(parseInt(t.amount) - avg) > 2 * stdev) {
      await flagTxn(t._id, "Unusual amount deviation", 30);
    }
  }

  // =========================
  // RULE 5: ML integration 🚀
  // =========================
  console.log("🤖 Running ML predictions for all transactions...");

  for (const txn of txns) {
    try {
      const scriptPath = path.join(__dirname, "../../ml/predict.py");

      // ✅ Make timestamp stable
      const cleanTimestamp = new Date(txn.timestamp)
        .toISOString()
        .replace("T", " ")
        .split(".")[0];

      const cmd = `python "${scriptPath}" --amount ${txn.amount} --timestamp "${cleanTimestamp}"`;

      const output = execSync(cmd, { encoding: "utf-8" });
      const result = JSON.parse(output.trim());

      const update = await Transaction.findById(txn._id);
      if (!update) continue;

      update.mlPrediction = result.mlPrediction;
      update.mlRiskScore = result.mlRiskScore;

      // ML Decision
      if (update.mlRiskScore >= 70) {
        update.flagged = true;
        update.reason = mergeReason(update.reason, "ML flagged suspicious");
        update.riskScore = Math.min((update.riskScore || 0) + 40, 100);
        update.status = "🚨 suspicious";
      } else if (update.mlRiskScore >= 40) {
        update.flagged = true;
        update.reason = mergeReason(update.reason, "ML watchlist");
        update.riskScore = Math.min((update.riskScore || 0) + 20, 100);
        update.status = "⚠️ watchlist";
      }

      await update.save();

      console.log(
        `🤖 ML TxnHash: ${update.txnHash} | ${update.mlPrediction} | ML Risk=${update.mlRiskScore}`
      );
    } catch (err) {
      console.error("❌ ML Prediction Error:", err.message);

      const update = await Transaction.findById(txn._id);
      if (!update) continue;

      update.mlPrediction = "⚠️ ML Error";
      update.mlRiskScore = 0;

      await update.save();

      console.log(`🤖 ML TxnHash: ${update.txnHash} | ⚠️ ML Error | ML Risk=0`);
    }
  }

  // ✅ Final summary
  const suspiciousCount = await Transaction.countDocuments({ status: "🚨 suspicious" });
  const watchlistCount = await Transaction.countDocuments({ status: "⚠️ watchlist" });
  const normalCount = await Transaction.countDocuments({ status: "✅ normal" });

  console.log(`🚨 Suspicious flagged: ${suspiciousCount}`);
  console.log(`⚠️ Watchlist flagged: ${watchlistCount}`);
  console.log(`✅ Normal flagged: ${normalCount}`);

  await mongoose.connection.close();
}

// =============================
// Helpers
// =============================

function mergeReason(currentReason, newReason) {
  if (!currentReason || currentReason === "Normal transaction") return newReason;

  // prevent duplicates
  if (currentReason.includes(newReason)) return currentReason;

  return currentReason + " + " + newReason;
}

async function flagTxn(txnId, reason, scoreAdd) {
  const update = await Transaction.findById(txnId);
  if (!update) return;

  update.flagged = true;
  update.reason = mergeReason(update.reason, reason);

  update.riskScore = Math.min((update.riskScore || 0) + scoreAdd, 100);

  if (update.riskScore >= 70) {
    update.status = "🚨 suspicious";
  } else if (update.riskScore >= 30) {
    update.status = "⚠️ watchlist";
  } else {
    update.status = "✅ normal";
  }

  await update.save();

  console.log(
    `⚠️ Flagged TxnHash: ${update.txnHash} | ${update.reason} | Score=${update.riskScore}`
  );
}

main().catch(err => {
  console.error("❌ Error:", err);
  process.exit(1);
});
