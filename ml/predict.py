import argparse
import json
import joblib
import pandas as pd
import sys
import warnings
import os

# ✅ Hide annoying pandas warnings
warnings.filterwarnings("ignore", category=UserWarning)

# ✅ Fix Windows emoji printing
try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass


def main():
    try:
        parser = argparse.ArgumentParser()
        parser.add_argument("--amount", type=float, required=True)
        parser.add_argument("--timestamp", type=str, required=True)
        args = parser.parse_args()

        amount = args.amount
        timestamp_str = args.timestamp

        # ✅ Parse timestamp
        ts = pd.to_datetime(timestamp_str, errors="coerce")

        if pd.isna(ts):
            print(json.dumps({
                "mlPrediction": "⚠️ Error",
                "mlRiskScore": 0,
                "error": f"Invalid timestamp: {timestamp_str}"
            }, ensure_ascii=False))
            return

        hour = int(ts.hour)
        dayofweek = int(ts.dayofweek)

        # ✅ Load model from SAME folder as predict.py
        script_dir = os.path.dirname(os.path.abspath(__file__))
        model_path = os.path.join(script_dir, "fraud_model.pkl")

        if not os.path.exists(model_path):
            print(json.dumps({
                "mlPrediction": "⚠️ Error",
                "mlRiskScore": 0,
                "error": f"Model not found: {model_path}"
            }, ensure_ascii=False))
            return

        model = joblib.load(model_path)

        # ✅ SAME feature names as training
        X = pd.DataFrame([{
            "amount": amount,
            "hour": hour,
            "dayofweek": dayofweek
        }])

        prob = model.predict_proba(X)[0][1]
        risk_score = round(float(prob) * 100, 2)

        if risk_score >= 70:
            label = "🚨 Suspicious"
        elif risk_score >= 40:
            label = "⚠️ Watchlist"
        else:
            label = "✅ Normal"

        print(json.dumps({
            "mlPrediction": label,
            "mlRiskScore": risk_score
        }, ensure_ascii=False))

    except Exception as e:
        # ✅ Show real error always
        print(json.dumps({
            "mlPrediction": "⚠️ Error",
            "mlRiskScore": 0,
            "error": str(e)
        }, ensure_ascii=False))


if __name__ == "__main__":
    main()
