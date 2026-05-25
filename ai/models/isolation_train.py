# Simple IsolationForest baseline for wallet anomaly scoring
import json
import pandas as pd
from sklearn.ensemble import IsolationForest
import numpy as np

def load_txs(path='sim_txs.json'):
    with open(path) as f:
        return json.load(f)

def make_features(txs):
    df = pd.DataFrame(txs)
    # per-wallet features
    in_agg = df.groupby('to').amount.agg(['sum','count']).rename(columns={'sum':'in_sum','count':'in_count'})
    out_agg = df.groupby('from').amount.agg(['sum','count']).rename(columns={'sum':'out_sum','count':'out_count'})
    wallets = set(df['from']).union(set(df['to']))
    rows = []
    for w in wallets:
        in_sum = in_agg.loc[w].in_sum if w in in_agg.index else 0.0
        in_count = int(in_agg.loc[w].in_count) if w in in_agg.index else 0
        out_sum = out_agg.loc[w].out_sum if w in out_agg.index else 0.0
        out_count = int(out_agg.loc[w].out_count) if w in out_agg.index else 0
        rows.append({'wallet':w,'in_sum':in_sum,'in_count':in_count,'out_sum':out_sum,'out_count':out_count})
    feat = pd.DataFrame(rows).set_index('wallet')
    feat.fillna(0,inplace=True)
    return feat

if __name__ == '__main__':
    txs = load_txs()
    feat = make_features(txs)
    model = IsolationForest(n_estimators=100, contamination=0.05, random_state=42)
    model.fit(feat.values)
    scores = model.decision_function(feat.values)
    preds = model.predict(feat.values)  # -1 anomaly, 1 normal
    out = []
    for w, s, p in zip(feat.index, scores, preds):
        out.append({'wallet': w, 'score': float(s), 'anomaly': int(p==-1)})
    with open('wallet_scores.json','w') as f:
        json.dump(out, f, indent=2)
    print('Wrote wallet_scores.json with', len(out), 'entries')
