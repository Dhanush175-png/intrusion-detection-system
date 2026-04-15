"""
ML Engine — Hybrid Random Forest + Isolation Forest inference with weighted scoring
"""
import os
import json
import numpy as np
import joblib
from collections import deque

# Path to saved models
MODEL_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "ml", "saved_models")

# NSL-KDD feature names (41 features)
FEATURE_NAMES = [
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
]

# Attack type mapping (NSL-KDD)
ATTACK_CATEGORIES = {
    0: "normal",
    1: "dos",
    2: "probe",
    3: "r2l",
    4: "u2r",
}


class MLEngine:
    """
    Hybrid ML engine combining Random Forest (supervised) and Isolation Forest (unsupervised).

    Scoring formula:
        weighted_score = alpha * rf_attack_prob + (1 - alpha) * if_anomaly_normalized
        is_attack = weighted_score > dynamic_threshold
    """

    def __init__(self, alpha=0.6):
        self.alpha = alpha  # Weight for Random Forest
        self.rf_model = None
        self.if_model = None
        self.scaler = None
        self.encoder = None
        self.shap_explainer = None
        self.loaded = False

        # Dynamic threshold tracking (sliding window)
        self.recent_scores = deque(maxlen=200)
        self.base_threshold = 0.5

        # Model performance metrics (loaded from evaluation)
        self.metrics = {
            "accuracy": 0.0,
            "precision": 0.0,
            "recall": 0.0,
            "f1_score": 0.0,
        }

        self._load_models()

    def _load_models(self):
        """Load trained models from disk."""
        try:
            self.rf_model = joblib.load(os.path.join(MODEL_DIR, "random_forest.joblib"))
            self.if_model = joblib.load(os.path.join(MODEL_DIR, "isolation_forest.joblib"))
            self.scaler = joblib.load(os.path.join(MODEL_DIR, "scaler.joblib"))
            self.encoder = joblib.load(os.path.join(MODEL_DIR, "encoder.joblib"))

            # Load metrics if available
            metrics_path = os.path.join(MODEL_DIR, "metrics.json")
            if os.path.exists(metrics_path):
                with open(metrics_path, "r") as f:
                    self.metrics = json.load(f)

            self.loaded = True
            print("[OK] ML models loaded successfully")
        except FileNotFoundError as e:
            print(f"[WARN] ML models not found: {e}")
            print("   Run 'python ml/train_model.py' to train models first.")
            self.loaded = False

    def preprocess(self, features_dict):
        """
        Preprocess raw features into model-ready format.
        Handles categorical encoding and scaling.
        """
        if not self.loaded:
            return None

        # Extract categorical and numerical features
        categorical_cols = ["protocol_type", "service", "flag"]
        numerical_cols = [f for f in FEATURE_NAMES if f not in categorical_cols]

        # Build numerical array
        numerical_values = []
        for col in numerical_cols:
            numerical_values.append(float(features_dict.get(col, 0)))
        numerical_arr = np.array([numerical_values])

        # Encode categoricals
        categorical_values = []
        for col in categorical_cols:
            categorical_values.append(features_dict.get(col, "other"))

        try:
            cat_encoded = self.encoder.transform([categorical_values])
        except Exception:
            # Fallback: create zero vector for unknown categories
            n_cat_features = self.encoder.transform(
                [["tcp", "http", "SF"]]
            ).shape[1]
            cat_encoded = np.zeros((1, n_cat_features))

        # Combine and scale
        combined = np.hstack([numerical_arr, cat_encoded])

        # Ensure correct number of features
        expected_features = self.scaler.n_features_in_
        if combined.shape[1] < expected_features:
            padding = np.zeros((1, expected_features - combined.shape[1]))
            combined = np.hstack([combined, padding])
        elif combined.shape[1] > expected_features:
            combined = combined[:, :expected_features]

        scaled = self.scaler.transform(combined)
        return scaled

    def predict(self, features_dict):
        """
        Run hybrid prediction pipeline:
        1. Random Forest → class probabilities
        2. Isolation Forest → anomaly score
        3. Weighted combination → final score
        4. Dynamic threshold → attack/normal classification
        """
        if not self.loaded:
            return self._generate_demo_prediction(features_dict)

        processed = self.preprocess(features_dict)
        if processed is None:
            return self._generate_demo_prediction(features_dict)

        # --- Random Forest Prediction ---
        rf_probs = self.rf_model.predict_proba(processed)[0]
        rf_class = self.rf_model.predict(processed)[0]
        rf_attack_prob = 1.0 - rf_probs[0]  # Probability of any attack (1 - P(normal))
        rf_label = ATTACK_CATEGORIES.get(rf_class, "unknown")

        # --- Isolation Forest Prediction ---
        if_raw_score = self.if_model.decision_function(processed)[0]
        # Normalize IF score: more negative = more anomalous → map to 0-1
        if_anomaly_normalized = max(0.0, min(1.0, 0.5 - if_raw_score))

        # --- Weighted Attack Score ---
        weighted_score = (
            self.alpha * rf_attack_prob +
            (1 - self.alpha) * if_anomaly_normalized
        )

        # --- Dynamic Threshold ---
        self.recent_scores.append(weighted_score)
        dynamic_threshold = self._compute_dynamic_threshold()

        # --- Final Classification ---
        is_attack = weighted_score > dynamic_threshold
        final_label = "attack" if is_attack else "normal"
        attack_type = rf_label if is_attack and rf_label != "normal" else (
            "anomaly" if is_attack else "normal"
        )

        # --- SHAP Values (top features) ---
        shap_values = self._compute_shap(processed)

        return {
            "rf_prediction": rf_label,
            "rf_confidence": float(max(rf_probs)),
            "rf_probabilities": {ATTACK_CATEGORIES[i]: float(p) for i, p in enumerate(rf_probs) if i < len(rf_probs)},
            "if_anomaly_score": float(if_anomaly_normalized),
            "if_raw_score": float(if_raw_score),
            "weighted_score": float(weighted_score),
            "dynamic_threshold": float(dynamic_threshold),
            "final_label": final_label,
            "attack_type": attack_type,
            "shap_values": shap_values,
        }

    def _compute_dynamic_threshold(self):
        """
        Dynamic threshold = mean(recent_scores) + 2 * std(recent_scores)
        Falls back to base_threshold if not enough data.
        """
        if len(self.recent_scores) < 10:
            return self.base_threshold

        scores = np.array(self.recent_scores)
        mean = np.mean(scores)
        std = np.std(scores)
        threshold = mean + 2 * std

        # Clamp between 0.3 and 0.9
        return float(np.clip(threshold, 0.3, 0.9))

    def _compute_shap(self, processed):
        """Compute SHAP values for the prediction."""
        try:
            if self.shap_explainer is None:
                import shap
                self.shap_explainer = shap.TreeExplainer(self.rf_model)

            shap_vals = self.shap_explainer.shap_values(processed)

            # For multi-class, get the SHAP values for the predicted class
            if isinstance(shap_vals, list):
                predicted_class = self.rf_model.predict(processed)[0]
                vals = shap_vals[predicted_class][0]
            else:
                vals = shap_vals[0]

            # Get feature names from scaler
            n_features = len(vals)
            feature_labels = [f"feature_{i}" for i in range(n_features)]

            # Map top features
            top_indices = np.argsort(np.abs(vals))[-10:][::-1]
            shap_result = []
            for idx in top_indices:
                shap_result.append({
                    "feature": feature_labels[idx] if idx < len(feature_labels) else f"f_{idx}",
                    "value": float(vals[idx]),
                    "abs_value": float(abs(vals[idx])),
                })

            return shap_result

        except Exception as e:
            print(f"SHAP computation warning: {e}")
            return []

    def _generate_demo_prediction(self, features_dict):
        """Generate realistic demo predictions when models aren't loaded."""
        import random

        attack_types = ["normal", "dos", "probe", "r2l", "u2r", "anomaly"]
        weights = [0.6, 0.15, 0.1, 0.05, 0.03, 0.07]
        attack_type = random.choices(attack_types, weights=weights, k=1)[0]

        is_attack = attack_type != "normal"
        rf_confidence = random.uniform(0.7, 0.99) if is_attack else random.uniform(0.8, 0.99)
        if_score = random.uniform(0.5, 0.95) if is_attack else random.uniform(0.05, 0.35)
        weighted = 0.6 * (1 - rf_confidence if not is_attack else rf_confidence) + 0.4 * if_score

        # Demo SHAP values
        demo_features = ["src_bytes", "dst_bytes", "duration", "count", "serror_rate",
                         "srv_count", "dst_host_count", "same_srv_rate", "protocol_type", "service"]
        shap_values = [
            {"feature": f, "value": round(random.uniform(-0.3, 0.3), 4), "abs_value": round(random.uniform(0, 0.3), 4)}
            for f in demo_features
        ]

        return {
            "rf_prediction": attack_type if is_attack else "normal",
            "rf_confidence": round(rf_confidence, 4),
            "rf_probabilities": {"normal": round(1 - weighted, 4), "dos": round(weighted * 0.4, 4),
                                 "probe": round(weighted * 0.3, 4), "r2l": round(weighted * 0.2, 4),
                                 "u2r": round(weighted * 0.1, 4)},
            "if_anomaly_score": round(if_score, 4),
            "if_raw_score": round(0.5 - if_score, 4),
            "weighted_score": round(weighted, 4),
            "dynamic_threshold": 0.5,
            "final_label": "attack" if is_attack else "normal",
            "attack_type": attack_type,
            "shap_values": shap_values,
        }

    def get_metrics(self):
        """Return current model performance metrics."""
        return self.metrics

    def get_threshold_info(self):
        """Return current dynamic threshold information."""
        scores = np.array(self.recent_scores) if self.recent_scores else np.array([0.5])
        return {
            "current_threshold": self._compute_dynamic_threshold(),
            "mean_score": float(np.mean(scores)),
            "std_score": float(np.std(scores)),
            "window_size": len(self.recent_scores),
        }


# Singleton instance
engine = MLEngine()
