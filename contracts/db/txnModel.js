const mongoose = require("mongoose");

const txnSchema = new mongoose.Schema({
  from: String,
  to: String,
  amount: String,
  txnHash: String,
  timestamp: Date,

  flagged: { type: Boolean, default: false },

  // ✅ Make reason a STRING
  reason: { type: String, default: "Normal transaction" },

  riskScore: { type: Number, default: 0 },
  status: { type: String, default: "✅ normal" },

  mlPrediction: { type: String, default: null },
  mlRiskScore: { type: Number, default: 0 }
});

module.exports = mongoose.model("Transaction", txnSchema);
