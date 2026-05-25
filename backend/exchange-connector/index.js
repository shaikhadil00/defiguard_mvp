const express = require('express');
const bodyParser = require('body-parser');
const Redis = require('ioredis');
const redis = new Redis();

const app = express();
app.use(bodyParser.json());

// Simulated webhook endpoint for transactions
app.post('/webhook/tx', async (req, res) => {
  const event = req.body; // {txHash, from, to, amount, timestamp}
  console.log("Received transaction:", event);
  await redis.publish('tx_events', JSON.stringify(event));
  res.status(200).send({ ok: true });
});

app.listen(3001, () => console.log('Exchange connector running on port 3001'));
