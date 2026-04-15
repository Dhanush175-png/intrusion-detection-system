"""
Prediction Routes — Accept network traffic features, return hybrid ML predictions
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from app import db, socketio
from app.models.attack_log import AttackLog
from app.services.ml_engine import engine
from app.services.geoip import lookup_ip, generate_random_ip
import json
import random
from datetime import datetime

predict_bp = Blueprint("predict", __name__)


@predict_bp.route("/predict", methods=["POST"])
@jwt_required()
def predict():
    """
    Accept network traffic features and return hybrid ML prediction.

    Expected JSON body: dict of NSL-KDD features
    Returns: prediction result with RF, IF, weighted score, SHAP values, and GeoIP
    """
    data = request.get_json()

    if not data:
        return jsonify({"error": "No features provided"}), 400

    # Run hybrid prediction
    result = engine.predict(data)

    # GeoIP lookup
    src_ip = data.get("src_ip", generate_random_ip())
    geo = lookup_ip(src_ip)

    # Store in database
    log_entry = AttackLog(
        timestamp=datetime.utcnow(),
        src_ip=src_ip,
        dst_ip=data.get("dst_ip", "192.168.1.1"),
        protocol=data.get("protocol_type", "tcp"),
        service=data.get("service", "http"),
        duration=float(data.get("duration", 0)),
        src_bytes=int(data.get("src_bytes", 0)),
        dst_bytes=int(data.get("dst_bytes", 0)),
        rf_prediction=result["rf_prediction"],
        rf_confidence=result["rf_confidence"],
        if_anomaly_score=result["if_anomaly_score"],
        weighted_score=result["weighted_score"],
        final_label=result["final_label"],
        attack_type=result["attack_type"],
        country=geo["country"],
        city=geo["city"],
        latitude=geo["latitude"],
        longitude=geo["longitude"],
        shap_values=json.dumps(result.get("shap_values", [])),
    )

    db.session.add(log_entry)
    db.session.commit()

    # Build response
    response = {
        **result,
        "id": log_entry.id,
        "timestamp": log_entry.timestamp.isoformat(),
        "src_ip": src_ip,
        "dst_ip": log_entry.dst_ip,
        "geo": geo,
    }

    # Emit to all connected dashboard clients via SocketIO
    socketio.emit("new_prediction", response)

    return jsonify(response), 200


@predict_bp.route("/simulate", methods=["POST"])
@jwt_required()
def simulate_traffic():
    """
    Simulate a batch of network traffic predictions for demo purposes.
    Generates N random traffic samples and runs them through the ML pipeline.
    """
    data = request.get_json() or {}
    count = min(int(data.get("count", 5)), 50)  # Max 50 at a time

    results = []
    protocols = ["tcp", "udp", "icmp"]
    services = ["http", "ftp", "smtp", "ssh", "dns", "telnet", "pop3", "imap4",
                "finger", "auth", "other", "private"]
    flags = ["SF", "S0", "REJ", "RSTO", "RSTR", "SH", "S1", "S2", "S3", "OTH"]

    for _ in range(count):
        # Generate realistic random features
        features = {
            "duration": random.uniform(0, 60000),
            "protocol_type": random.choice(protocols),
            "service": random.choice(services),
            "flag": random.choice(flags),
            "src_bytes": random.randint(0, 50000),
            "dst_bytes": random.randint(0, 50000),
            "land": random.choice([0, 0, 0, 0, 1]),
            "wrong_fragment": random.choice([0, 0, 0, 1]),
            "urgent": 0,
            "hot": random.randint(0, 5),
            "num_failed_logins": random.choice([0, 0, 0, 0, 1, 2]),
            "logged_in": random.choice([0, 1]),
            "num_compromised": random.choice([0, 0, 0, 1]),
            "root_shell": 0,
            "su_attempted": 0,
            "num_root": 0,
            "num_file_creations": random.choice([0, 0, 1]),
            "num_shells": 0,
            "num_access_files": random.choice([0, 0, 1]),
            "num_outbound_cmds": 0,
            "is_host_login": 0,
            "is_guest_login": random.choice([0, 0, 0, 1]),
            "count": random.randint(1, 511),
            "srv_count": random.randint(1, 511),
            "serror_rate": random.uniform(0, 1),
            "srv_serror_rate": random.uniform(0, 1),
            "rerror_rate": random.uniform(0, 1),
            "srv_rerror_rate": random.uniform(0, 1),
            "same_srv_rate": random.uniform(0, 1),
            "diff_srv_rate": random.uniform(0, 1),
            "srv_diff_host_rate": random.uniform(0, 1),
            "dst_host_count": random.randint(0, 255),
            "dst_host_srv_count": random.randint(0, 255),
            "dst_host_same_srv_rate": random.uniform(0, 1),
            "dst_host_diff_srv_rate": random.uniform(0, 1),
            "dst_host_same_src_port_rate": random.uniform(0, 1),
            "dst_host_srv_diff_host_rate": random.uniform(0, 1),
            "dst_host_serror_rate": random.uniform(0, 1),
            "dst_host_srv_serror_rate": random.uniform(0, 1),
            "dst_host_rerror_rate": random.uniform(0, 1),
            "dst_host_srv_rerror_rate": random.uniform(0, 1),
            "src_ip": generate_random_ip(),
        }

        result = engine.predict(features)
        src_ip = features["src_ip"]
        geo = lookup_ip(src_ip)

        log_entry = AttackLog(
            timestamp=datetime.utcnow(),
            src_ip=src_ip,
            dst_ip="192.168.1.1",
            protocol=features["protocol_type"],
            service=features["service"],
            duration=features["duration"],
            src_bytes=features["src_bytes"],
            dst_bytes=features["dst_bytes"],
            rf_prediction=result["rf_prediction"],
            rf_confidence=result["rf_confidence"],
            if_anomaly_score=result["if_anomaly_score"],
            weighted_score=result["weighted_score"],
            final_label=result["final_label"],
            attack_type=result["attack_type"],
            country=geo["country"],
            city=geo["city"],
            latitude=geo["latitude"],
            longitude=geo["longitude"],
            shap_values=json.dumps(result.get("shap_values", [])),
        )
        db.session.add(log_entry)

        response = {
            **result,
            "timestamp": log_entry.timestamp.isoformat(),
            "src_ip": src_ip,
            "dst_ip": "192.168.1.1",
            "geo": geo,
        }
        results.append(response)

        # Emit each prediction in real-time
        socketio.emit("new_prediction", response)

    db.session.commit()

    return jsonify({"count": len(results), "predictions": results}), 200
