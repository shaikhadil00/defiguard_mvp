// Simple exchange connector + oracle example (MVP)
const express = require('express');
const bodyParser = require('body-parser');
const Redis = require('ioredis');
const { ethers } = require('ethers');
const fs = require('fs');

const redis = new Redis(); // defaults to localhost:6379
const app = express();
app.use(bodyParser.json());

// Simple webhook receiver: POST /webhook/tx
app.post('/webhook/tx', async (req, res) => {
  try {
    const event = req.body; // { txHash, from, to, amount, timestamp }
    if (!event || !event.txHash) return res.status(400).send({error:'bad event'});
    await redis.publish('tx_events', JSON.stringify(event));
    console.log('Received event', event.txHash);
    return res.status(200).send({ok:true});
  } catch (e) {
    console.error(e);
    return res.status(500).send({error:'internal'});
  }
});

// Simple oracle: listens to tx_events and anchors evidence to local contract
async function startOracle() {
  const sub = new Redis();
  sub.subscribe('tx_events', (err, count) => {
    if (err) console.error(err);
    else console.log('Subscribed to tx_events');
  });
  sub.on('message', async (channel, message) => {
    const tx = JSON.parse(message);
    console.log('Oracle processing tx', tx.txHash);
    // For MVP, create a simple evidence bundle and write hash to contract via ethers
    try {
      const evidence = { tx: tx, processed_at: Date.now() };
      const json = JSON.stringify(evidence);
      const hash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes(json));
      // load config
      if (fs.existsSync('contract-config.json')) {
        const cfg = JSON.parse(fs.readFileSync('contract-config.json'));
        const provider = new ethers.providers.JsonRpcProvider(cfg.rpc || 'http://127.0.0.1:8545');
        const wallet = new ethers.Wallet(cfg.privateKey, provider);
        const abi = JSON.parse(fs.readFileSync('DeFiGuard.abi.json'));
        const contract = new ethers.Contract(cfg.address, abi, wallet);
        const txn = await contract.anchor(hash);
        await txn.wait();
        console.log('Anchored evidence on-chain:', hash);
      } else {
        console.log('contract-config.json missing - skipping on-chain anchor. Evidence hash:', hash);
      }
    } catch (e) {
      console.error('Oracle error', e.message);
    }
  });
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, async () => {
  console.log('Exchange connector running on port', PORT);
  startOracle().catch(console.error);
});
