"""
ML Training Script — Train Random Forest + Isolation Forest on NSL-KDD dataset

Usage:
    python ml/train_model.py

This script will:
1. Load NSL-KDD dataset (or generate synthetic data if not available)
2. Preprocess features (encode categoricals, scale numerics)
3. Train Random Forest (supervised multi-class classifier)
4. Train Isolation Forest (unsupervised anomaly detector)
5. Evaluate both models
6. Save models, scaler, encoder, and metrics to saved_models/
"""
import os
import sys
import json
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.preprocessing import OrdinalEncoder, MinMaxScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    classification_report, confusion_matrix
)
import joblib
import warnings
warnings.filterwarnings("ignore")

# Paths
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(SCRIPT_DIR, "..", "data")
MODEL_DIR = os.path.join(SCRIPT_DIR, "saved_models")

# NSL-KDD column names (41 features + label + difficulty)
COLUMN_NAMES = [
    "duration", "protocol_type", "service", "flag", "src_bytes", "dst_bytes",
    "land", "wrong_fragment", "urgent", "hot", "num_failed_logins", "logged_in",
    "num_compromised", "root_shell", "su_attempted", "num_root",
    "num_file_creations", "num_shells", "num_access_files", "num_outbound_cmds",
    "is_host_login", "is_guest_login", "count", "srv_count", "serror_rate",
    "srv_serror_rate", "rerror_rate", "srv_rerror_rate", "same_srv_rate",
    "diff_srv_rate", "srv_diff_host_rate", "dst_host_count", "dst_host_srv_count",
    "dst_host_same_srv_rate", "dst_host_diff_srv_rate", "dst_host_same_src_port_rate",
    "dst_host_srv_diff_host_rate", "dst_host_serror_rate", "dst_host_srv_serror_rate",
    "dst_host_rerror_rate", "dst_host_srv_rerror_rate",
    "label", "difficulty"
]

# Attack type → category mapping
ATTACK_MAP = {
    "normal": "normal",
    # DoS attacks
    "back": "dos", "land": "dos", "neptune": "dos", "pod": "dos",
    "smurf": "dos", "teardrop": "dos", "apache2": "dos", "udpstorm": "dos",
    "processtable": "dos", "mailbomb": "dos",
    # Probe attacks
    "satan": "probe", "ipsweep": "probe", "nmap": "probe", "portsweep": "probe",
    "mscan": "probe", "saint": "probe",
    # R2L attacks
    "guess_passwd": "r2l", "ftp_write": "r2l", "imap": "r2l", "phf": "r2l",
    "multihop": "r2l", "warezmaster": "r2l", "warezclient": "r2l", "spy": "r2l",
    "xlock": "r2l", "xsnoop": "r2l", "snmpguess": "r2l", "snmpgetattack": "r2l",
    "httptunnel": "r2l", "sendmail": "r2l", "named": "r2l", "worm": "r2l",
    # U2R attacks
    "buffer_overflow": "u2r", "loadmodule": "u2r", "rootkit": "u2r", "perl": "u2r",
    "sqlattack": "u2r", "xterm": "u2r", "ps": "u2r",
}

CATEGORY_TO_INT = {"normal": 0, "dos": 1, "probe": 2, "r2l": 3, "u2r": 4}


def generate_synthetic_data(n_samples=20000):
    """
    Generate synthetic NSL-KDD-like data for training when actual dataset is unavailable.
    """
    print("[INFO] Generating synthetic training data...")
    np.random.seed(42)

    protocols = ["tcp", "udp", "icmp"]
    services = ["http", "ftp", "smtp", "ssh", "dns", "telnet", "pop3",
                "finger", "auth", "other", "private", "domain_u"]
    flags = ["SF", "S0", "REJ", "RSTO", "RSTR", "SH", "S1", "S2", "S3", "OTH"]

    data = []
    labels = []

    for i in range(n_samples):
        # Decide if normal or attack
        r = np.random.random()
        if r < 0.55:
            label = "normal"
        elif r < 0.75:
            label = "dos"
        elif r < 0.88:
            label = "probe"
        elif r < 0.96:
            label = "r2l"
        else:
            label = "u2r"

        if label == "normal":
            row = {
                "duration": np.random.exponential(50),
                "protocol_type": np.random.choice(protocols, p=[0.7, 0.2, 0.1]),
                "service": np.random.choice(services, p=[0.35, 0.1, 0.1, 0.1, 0.05,
                                                         0.05, 0.05, 0.02, 0.03, 0.05, 0.05, 0.05]),
                "flag": np.random.choice(flags, p=[0.7, 0.05, 0.05, 0.03, 0.03,
                                                   0.02, 0.04, 0.03, 0.03, 0.02]),
                "src_bytes": int(np.random.exponential(500)),
                "dst_bytes": int(np.random.exponential(2000)),
                "land": 0,
                "wrong_fragment": 0,
                "urgent": 0,
                "hot": np.random.choice([0, 0, 0, 1]),
                "num_failed_logins": 0,
                "logged_in": np.random.choice([0, 1], p=[0.3, 0.7]),
                "num_compromised": 0,
                "root_shell": 0,
                "su_attempted": 0,
                "num_root": 0,
                "num_file_creations": 0,
                "num_shells": 0,
                "num_access_files": 0,
                "num_outbound_cmds": 0,
                "is_host_login": 0,
                "is_guest_login": 0,
                "count": np.random.randint(1, 50),
                "srv_count": np.random.randint(1, 50),
                "serror_rate": np.random.uniform(0, 0.1),
                "srv_serror_rate": np.random.uniform(0, 0.1),
                "rerror_rate": np.random.uniform(0, 0.1),
                "srv_rerror_rate": np.random.uniform(0, 0.1),
                "same_srv_rate": np.random.uniform(0.8, 1.0),
                "diff_srv_rate": np.random.uniform(0, 0.2),
                "srv_diff_host_rate": np.random.uniform(0, 0.2),
                "dst_host_count": np.random.randint(50, 255),
                "dst_host_srv_count": np.random.randint(50, 255),
                "dst_host_same_srv_rate": np.random.uniform(0.7, 1.0),
                "dst_host_diff_srv_rate": np.random.uniform(0, 0.2),
                "dst_host_same_src_port_rate": np.random.uniform(0, 0.3),
                "dst_host_srv_diff_host_rate": np.random.uniform(0, 0.1),
                "dst_host_serror_rate": np.random.uniform(0, 0.1),
                "dst_host_srv_serror_rate": np.random.uniform(0, 0.1),
                "dst_host_rerror_rate": np.random.uniform(0, 0.1),
                "dst_host_srv_rerror_rate": np.random.uniform(0, 0.1),
            }
        elif label == "dos":
            row = {
                "duration": np.random.choice([0, 0, 0, np.random.exponential(5)]),
                "protocol_type": np.random.choice(protocols, p=[0.5, 0.2, 0.3]),
                "service": np.random.choice(services[:6]),
                "flag": np.random.choice(["S0", "SF", "REJ"], p=[0.5, 0.3, 0.2]),
                "src_bytes": int(np.random.exponential(5000)),
                "dst_bytes": int(np.random.choice([0, 0, np.random.exponential(500)])),
                "land": np.random.choice([0, 0, 0, 1]),
                "wrong_fragment": np.random.choice([0, 0, 1, 3]),
                "urgent": 0,
                "hot": 0,
                "num_failed_logins": 0,
                "logged_in": 0,
                "num_compromised": 0,
                "root_shell": 0,
                "su_attempted": 0,
                "num_root": 0,
                "num_file_creations": 0,
                "num_shells": 0,
                "num_access_files": 0,
                "num_outbound_cmds": 0,
                "is_host_login": 0,
                "is_guest_login": 0,
                "count": np.random.randint(100, 511),
                "srv_count": np.random.randint(1, 50),
                "serror_rate": np.random.uniform(0.7, 1.0),
                "srv_serror_rate": np.random.uniform(0.7, 1.0),
                "rerror_rate": np.random.uniform(0, 0.3),
                "srv_rerror_rate": np.random.uniform(0, 0.3),
                "same_srv_rate": np.random.uniform(0, 0.3),
                "diff_srv_rate": np.random.uniform(0.5, 1.0),
                "srv_diff_host_rate": np.random.uniform(0.3, 1.0),
                "dst_host_count": np.random.randint(200, 255),
                "dst_host_srv_count": np.random.randint(1, 50),
                "dst_host_same_srv_rate": np.random.uniform(0, 0.3),
                "dst_host_diff_srv_rate": np.random.uniform(0.5, 1.0),
                "dst_host_same_src_port_rate": np.random.uniform(0, 0.5),
                "dst_host_srv_diff_host_rate": np.random.uniform(0.3, 1.0),
                "dst_host_serror_rate": np.random.uniform(0.7, 1.0),
                "dst_host_srv_serror_rate": np.random.uniform(0.7, 1.0),
                "dst_host_rerror_rate": np.random.uniform(0, 0.3),
                "dst_host_srv_rerror_rate": np.random.uniform(0, 0.3),
            }
        elif label == "probe":
            row = {
                "duration": np.random.choice([0, np.random.exponential(10)]),
                "protocol_type": np.random.choice(protocols, p=[0.4, 0.2, 0.4]),
                "service": np.random.choice(services),
                "flag": np.random.choice(flags, p=[0.3, 0.15, 0.2, 0.1, 0.05,
                                                   0.05, 0.05, 0.03, 0.04, 0.03]),
                "src_bytes": int(np.random.exponential(300)),
                "dst_bytes": int(np.random.exponential(300)),
                "land": 0,
                "wrong_fragment": np.random.choice([0, 0, 1]),
                "urgent": 0,
                "hot": 0,
                "num_failed_logins": 0,
                "logged_in": 0,
                "num_compromised": 0,
                "root_shell": 0,
                "su_attempted": 0,
                "num_root": 0,
                "num_file_creations": 0,
                "num_shells": 0,
                "num_access_files": 0,
                "num_outbound_cmds": 0,
                "is_host_login": 0,
                "is_guest_login": 0,
                "count": np.random.randint(50, 300),
                "srv_count": np.random.randint(1, 30),
                "serror_rate": np.random.uniform(0, 0.5),
                "srv_serror_rate": np.random.uniform(0, 0.5),
                "rerror_rate": np.random.uniform(0.3, 0.8),
                "srv_rerror_rate": np.random.uniform(0.3, 0.8),
                "same_srv_rate": np.random.uniform(0.2, 0.6),
                "diff_srv_rate": np.random.uniform(0.3, 0.8),
                "srv_diff_host_rate": np.random.uniform(0.2, 0.8),
                "dst_host_count": np.random.randint(100, 255),
                "dst_host_srv_count": np.random.randint(1, 100),
                "dst_host_same_srv_rate": np.random.uniform(0.2, 0.6),
                "dst_host_diff_srv_rate": np.random.uniform(0.3, 0.7),
                "dst_host_same_src_port_rate": np.random.uniform(0, 0.5),
                "dst_host_srv_diff_host_rate": np.random.uniform(0.2, 0.7),
                "dst_host_serror_rate": np.random.uniform(0, 0.5),
                "dst_host_srv_serror_rate": np.random.uniform(0, 0.5),
                "dst_host_rerror_rate": np.random.uniform(0.3, 0.8),
                "dst_host_srv_rerror_rate": np.random.uniform(0.3, 0.8),
            }
        else:  # r2l or u2r
            row = {
                "duration": np.random.exponential(200),
                "protocol_type": "tcp",
                "service": np.random.choice(["ftp", "telnet", "ssh", "smtp", "http"]),
                "flag": np.random.choice(["SF", "S0", "REJ"]),
                "src_bytes": int(np.random.exponential(1000)),
                "dst_bytes": int(np.random.exponential(3000)),
                "land": 0,
                "wrong_fragment": 0,
                "urgent": np.random.choice([0, 0, 1]),
                "hot": np.random.randint(0, 10),
                "num_failed_logins": np.random.choice([0, 1, 2, 3, 4]),
                "logged_in": np.random.choice([0, 1]),
                "num_compromised": np.random.choice([0, 0, 1, 2]),
                "root_shell": np.random.choice([0, 0, 1]) if label == "u2r" else 0,
                "su_attempted": np.random.choice([0, 0, 1]) if label == "u2r" else 0,
                "num_root": np.random.choice([0, 0, 1, 3]) if label == "u2r" else 0,
                "num_file_creations": np.random.choice([0, 0, 1]),
                "num_shells": np.random.choice([0, 0, 1]) if label == "u2r" else 0,
                "num_access_files": np.random.choice([0, 1]),
                "num_outbound_cmds": 0,
                "is_host_login": 0,
                "is_guest_login": np.random.choice([0, 0, 1]),
                "count": np.random.randint(1, 30),
                "srv_count": np.random.randint(1, 20),
                "serror_rate": np.random.uniform(0, 0.3),
                "srv_serror_rate": np.random.uniform(0, 0.3),
                "rerror_rate": np.random.uniform(0, 0.4),
                "srv_rerror_rate": np.random.uniform(0, 0.4),
                "same_srv_rate": np.random.uniform(0.5, 1.0),
                "diff_srv_rate": np.random.uniform(0, 0.5),
                "srv_diff_host_rate": np.random.uniform(0, 0.3),
                "dst_host_count": np.random.randint(1, 100),
                "dst_host_srv_count": np.random.randint(1, 100),
                "dst_host_same_srv_rate": np.random.uniform(0.3, 0.8),
                "dst_host_diff_srv_rate": np.random.uniform(0.1, 0.5),
                "dst_host_same_src_port_rate": np.random.uniform(0, 0.5),
                "dst_host_srv_diff_host_rate": np.random.uniform(0, 0.3),
                "dst_host_serror_rate": np.random.uniform(0, 0.3),
                "dst_host_srv_serror_rate": np.random.uniform(0, 0.3),
                "dst_host_rerror_rate": np.random.uniform(0, 0.3),
                "dst_host_srv_rerror_rate": np.random.uniform(0, 0.3),
            }

        data.append(row)
        labels.append(label)

    df = pd.DataFrame(data)
    df["label"] = labels
    return df


def load_data():
    """Load NSL-KDD dataset or generate synthetic data."""
    train_path = os.path.join(DATA_DIR, "KDDTrain+.txt")
    test_path = os.path.join(DATA_DIR, "KDDTest+.txt")

    if os.path.exists(train_path):
        print("[INFO] Loading NSL-KDD dataset...")
        train_df = pd.read_csv(train_path, names=COLUMN_NAMES, header=None)
        test_df = pd.read_csv(test_path, names=COLUMN_NAMES, header=None)

        # Map attack labels to categories
        train_df["label"] = train_df["label"].str.strip().map(
            lambda x: ATTACK_MAP.get(x, "unknown")
        )
        test_df["label"] = test_df["label"].str.strip().map(
            lambda x: ATTACK_MAP.get(x, "unknown")
        )

        # Remove unknown labels
        train_df = train_df[train_df["label"] != "unknown"]
        test_df = test_df[test_df["label"] != "unknown"]

        # Drop difficulty column
        train_df = train_df.drop("difficulty", axis=1, errors="ignore")
        test_df = test_df.drop("difficulty", axis=1, errors="ignore")

        df = pd.concat([train_df, test_df], ignore_index=True)
        print(f"   Loaded {len(df)} samples")
    else:
        print("[WARN] NSL-KDD dataset not found in backend/data/")
        print("   Generating synthetic training data instead...")
        df = generate_synthetic_data(n_samples=25000)

    return df


def preprocess(df):
    """Preprocess features: encode categoricals, scale numerics."""
    categorical_cols = ["protocol_type", "service", "flag"]
    feature_cols = [c for c in df.columns if c != "label"]
    numerical_cols = [c for c in feature_cols if c not in categorical_cols]

    # Encode categoricals with OrdinalEncoder
    encoder = OrdinalEncoder(handle_unknown="use_encoded_value", unknown_value=-1)
    cat_encoded = encoder.fit_transform(df[categorical_cols])

    # Combine numerical + encoded categorical
    numerical_data = df[numerical_cols].values.astype(float)
    X = np.hstack([numerical_data, cat_encoded])

    # Scale all features
    scaler = MinMaxScaler()
    X_scaled = scaler.fit_transform(X)

    # Encode labels
    y = df["label"].map(CATEGORY_TO_INT).values

    return X_scaled, y, scaler, encoder


def train_and_evaluate():
    """Main training pipeline."""
    print("\n" + "=" * 60)
    print("  [ML] NIDS ML Training Pipeline")
    print("=" * 60)

    # 1. Load data
    df = load_data()
    print(f"\n[DATA] Dataset shape: {df.shape}")
    print(f"   Label distribution:")
    for label, count in df["label"].value_counts().items():
        print(f"     {label}: {count} ({count/len(df)*100:.1f}%)")

    # 2. Preprocess
    print("\n[STEP] Preprocessing features...")
    X, y, scaler, encoder = preprocess(df)
    print(f"   Feature matrix: {X.shape}")

    # 3. Split data
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, random_state=42, stratify=y
    )
    print(f"   Train: {X_train.shape[0]} | Test: {X_test.shape[0]}")

    # 4. Train Random Forest
    print("\n[STEP] Training Random Forest (supervised)...")
    rf = RandomForestClassifier(
        n_estimators=100,
        max_depth=20,
        min_samples_split=5,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1,
        class_weight="balanced",
    )
    rf.fit(X_train, y_train)

    rf_pred = rf.predict(X_test)
    rf_accuracy = accuracy_score(y_test, rf_pred)
    rf_precision = precision_score(y_test, rf_pred, average="weighted")
    rf_recall = recall_score(y_test, rf_pred, average="weighted")
    rf_f1 = f1_score(y_test, rf_pred, average="weighted")

    print(f"   [OK] Accuracy:  {rf_accuracy:.4f}")
    print(f"   [OK] Precision: {rf_precision:.4f}")
    print(f"   [OK] Recall:    {rf_recall:.4f}")
    print(f"   [OK] F1-Score:  {rf_f1:.4f}")

    print(f"\n   Classification Report:")
    target_names = ["normal", "dos", "probe", "r2l", "u2r"]
    print(classification_report(y_test, rf_pred, target_names=target_names))

    # 5. Train Isolation Forest (on normal traffic only)
    print("\n[STEP] Training Isolation Forest (unsupervised)...")
    normal_mask = y_train == 0
    X_normal = X_train[normal_mask]
    print(f"   Training on {X_normal.shape[0]} normal samples")

    iso_forest = IsolationForest(
        n_estimators=100,
        contamination=0.1,
        max_samples="auto",
        random_state=42,
        n_jobs=-1,
    )
    iso_forest.fit(X_normal)

    # Evaluate Isolation Forest
    if_pred = iso_forest.predict(X_test)
    if_labels = np.where(if_pred == -1, 1, 0)  # -1 = anomaly → 1, 1 = normal → 0
    y_binary = np.where(y_test > 0, 1, 0)  # Any attack → 1

    if_accuracy = accuracy_score(y_binary, if_labels)
    print(f"   [OK] Binary Anomaly Detection Accuracy: {if_accuracy:.4f}")

    # 6. Save models
    os.makedirs(MODEL_DIR, exist_ok=True)

    print("\n[STEP] Saving models...")
    joblib.dump(rf, os.path.join(MODEL_DIR, "random_forest.joblib"))
    joblib.dump(iso_forest, os.path.join(MODEL_DIR, "isolation_forest.joblib"))
    joblib.dump(scaler, os.path.join(MODEL_DIR, "scaler.joblib"))
    joblib.dump(encoder, os.path.join(MODEL_DIR, "encoder.joblib"))

    # Save metrics
    metrics = {
        "accuracy": round(rf_accuracy, 4),
        "precision": round(rf_precision, 4),
        "recall": round(rf_recall, 4),
        "f1_score": round(rf_f1, 4),
        "if_binary_accuracy": round(if_accuracy, 4),
        "train_samples": int(X_train.shape[0]),
        "test_samples": int(X_test.shape[0]),
        "n_features": int(X.shape[1]),
    }
    with open(os.path.join(MODEL_DIR, "metrics.json"), "w") as f:
        json.dump(metrics, f, indent=2)

    print("   [OK] random_forest.joblib")
    print("   [OK] isolation_forest.joblib")
    print("   [OK] scaler.joblib")
    print("   [OK] encoder.joblib")
    print("   [OK] metrics.json")

    print("\n" + "=" * 60)
    print("  [OK] Training complete! Models saved to ml/saved_models/")
    print("=" * 60 + "\n")

    return metrics


if __name__ == "__main__":
    train_and_evaluate()
