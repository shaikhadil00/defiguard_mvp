# Synthetic transaction generator
import random, json, uuid, time
wallets = [f"wallet_{i}" for i in range(50)]
def gen_tx():
    a = random.choice(wallets)
    b = random.choice(wallets)
    while b == a:
        b = random.choice(wallets)
    amt = round(random.expovariate(1/5000), 2)
    return { "txHash": str(uuid.uuid4()), "from": a, "to": b, "amount": amt, "timestamp": int(time.time()) }

if __name__ == '__main__':
    txs = [gen_tx() for _ in range(500)]
    with open('sim_txs.json','w') as f:
        json.dump(txs, f, indent=2)
    print('Wrote sim_txs.json with', len(txs), 'transactions')
