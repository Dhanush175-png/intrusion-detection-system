"""
AttackLog Model — stores every prediction made by the NIDS engine
"""
from app import db
from datetime import datetime


class AttackLog(db.Model):
    __tablename__ = "attack_logs"

    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow, index=True)

    # Network features (key fields for display)
    src_ip = db.Column(db.String(45), nullable=True)
    dst_ip = db.Column(db.String(45), nullable=True)
    protocol = db.Column(db.String(10), nullable=True)
    service = db.Column(db.String(30), nullable=True)
    duration = db.Column(db.Float, nullable=True)
    src_bytes = db.Column(db.Integer, nullable=True)
    dst_bytes = db.Column(db.Integer, nullable=True)

    # Prediction results
    rf_prediction = db.Column(db.String(20), nullable=False)    # e.g., "normal", "dos", "probe"
    rf_confidence = db.Column(db.Float, nullable=False)
    if_anomaly_score = db.Column(db.Float, nullable=False)
    weighted_score = db.Column(db.Float, nullable=False)
    final_label = db.Column(db.String(20), nullable=False)       # "normal" or "attack"
    attack_type = db.Column(db.String(30), nullable=True)        # specific attack type

    # GeoIP
    country = db.Column(db.String(100), nullable=True)
    city = db.Column(db.String(100), nullable=True)
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)

    # SHAP (stored as JSON string)
    shap_values = db.Column(db.Text, nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "timestamp": self.timestamp.isoformat(),
            "src_ip": self.src_ip,
            "dst_ip": self.dst_ip,
            "protocol": self.protocol,
            "service": self.service,
            "duration": self.duration,
            "src_bytes": self.src_bytes,
            "dst_bytes": self.dst_bytes,
            "rf_prediction": self.rf_prediction,
            "rf_confidence": round(self.rf_confidence, 4),
            "if_anomaly_score": round(self.if_anomaly_score, 4),
            "weighted_score": round(self.weighted_score, 4),
            "final_label": self.final_label,
            "attack_type": self.attack_type,
            "country": self.country,
            "city": self.city,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "shap_values": self.shap_values,
        }
