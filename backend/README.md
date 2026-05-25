Backend service (MVP)
- /webhook/tx : POST transactions {txHash, from, to, amount, timestamp}
- Uses Redis channel 'tx_events' to publish events.
- Oracle listens and (optionally) anchors evidence to on-chain contract when contract-config.json is present.
