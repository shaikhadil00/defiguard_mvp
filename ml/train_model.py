import pandas as pd
from sklearn.ensemble import RandomForestClassifier
import joblib
import warnings

# Suppress pandas UserWarnings about old dependencies like numexpr
# It's better to update your environment, but this prevents the warning from cluttering the output.
warnings.filterwarnings("ignore", category=UserWarning)

# Load the exported data
df = pd.read_csv("../training_data.csv")

# Clean the 'timestamp' column and convert it to datetime objects.
# The previous `DateParseError` indicates a non-standard format.
# We first remove the part pandas cannot automatically parse, like "(India Standard Time)".
try:
    df["timestamp"] = df["timestamp"].str.replace(r"\s+\(.*\)", "", regex=True)
    # The format string matches: Thu Sep 18 2025 16:28:48 GMT+0530
    df["timestamp"] = pd.to_datetime(df["timestamp"], format="%a %b %d %Y %H:%M:%S GMT%z")
except Exception as e:
    print(f"Error parsing timestamp column: {e}")
    # Fallback to an alternative, more flexible parser if the above fails
    # This might be slower, but is more robust.
    df["timestamp"] = pd.to_datetime(df["timestamp"], errors='coerce')
    # Drop rows where timestamp parsing failed
    df.dropna(subset=['timestamp'], inplace=True)

# Feature engineering: extract hour and day of week
df["hour"] = df["timestamp"].dt.hour
df["dayofweek"] = df["timestamp"].dt.dayofweek

# Select features
X = df[["amount", "hour", "dayofweek"]]

# Target (flagged -> suspicious or not)
y = df["flagged"].astype(int)

# Train a simple Random Forest
model = RandomForestClassifier(n_estimators=100, random_state=42)
model.fit(X, y)

# Save the model
joblib.dump(model, "fraud_model.pkl")

print("✅ Model trained and saved as fraud_model.pkl")