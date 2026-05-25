const mongoose = require("mongoose");
const Transaction = require("../db/txnModel");
const { Parser } = require("json2csv");
const fs = require("fs");
const chalk = require("chalk"); // for colored output

// Simple argument parser
function parseArgs() {
  const args = process.argv.slice(2);
  let options = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith("--")) {
      const key = args[i].replace("--", "");
      const value =
        args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : true;
      options[key] = value;
    }
  }
  return options;
}

async function main() {
  const args = parseArgs();

  // Connect to MongoDB
  await mongoose.connect("mongodb://127.0.0.1:27017/defiguard");

  console.log("✅ Connected to MongoDB");

  // Build filters
  const filter = {};
  if (args.from) filter.from = args.from;
  if (args.to) filter.to = args.to;

  if (args.minAmount || args.maxAmount) {
    filter.amount = {};
    if (args.minAmount) filter.amount.$gte = parseInt(args.minAmount);
    if (args.maxAmount) filter.amount.$lte = parseInt(args.maxAmount);
  }

  // Fetch transactions
  const txns = await Transaction.find(filter).sort({ timestamp: -1 });

  if (txns.length === 0) {
    console.log("⚠️ No transactions found for given filters.");
  } else {
    const suspicious = txns.filter((t) => t.flagged);
    const normal = txns.filter((t) => !t.flagged);

    console.log(
      chalk.yellow(
        `📜 Found ${txns.length} transactions: ${normal.length} normal, ${suspicious.length} suspicious`
      )
    );

    // --- Suspicious transactions 🚨 ---
    if (suspicious.length > 0) {
      console.log(chalk.red("\n🚨 Suspicious Transactions:"));
      suspicious.forEach((t, i) => {
        console.log(chalk.red(`\n#${i + 1}`));
        console.log("   From:    ", t.from);
        console.log("   To:      ", t.to);
        console.log("   Amount:  ", t.amount);
        console.log("   TxnHash: ", t.txnHash);
        console.log("   Reason:  ", t.reason);
        console.log("   RiskScore:", t.riskScore);
        console.log("   Time:    ", t.timestamp);
        console.log("----------------------------------------");
      });
    }

    // --- Normal transactions ✅ ---
    if (normal.length > 0) {
      console.log(chalk.green("\n✅ Normal Transactions:"));
      normal.forEach((t, i) => {
        console.log(chalk.green(`\n#${i + 1}`));
        console.log("   From:    ", t.from);
        console.log("   To:      ", t.to);
        console.log("   Amount:  ", t.amount);
        console.log("   TxnHash: ", t.txnHash);
        console.log("   Time:    ", t.timestamp);
        console.log("----------------------------------------");
      });
    }

    // --- Export to CSV if asked ---
    if (args.export) {
      const fields = [
        "from",
        "to",
        "amount",
        "txnHash",
        "timestamp",
        "flagged",
        "reason",
        "riskScore",
      ];
      const parser = new Parser({ fields });
      const csv = parser.parse(txns);

      fs.writeFileSync("transactions_export.csv", csv);
      console.log(
        `📂 Exported ${txns.length} transaction(s) to transactions_export.csv`
      );
    }
  }

  mongoose.connection.close();
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });
