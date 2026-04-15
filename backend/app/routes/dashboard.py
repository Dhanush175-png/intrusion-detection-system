"""
Dashboard Routes — Model metrics, threshold info, and GeoIP data
"""
from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required
from app import db
from app.models.attack_log import AttackLog
from app.services.ml_engine import engine
from sqlalchemy import desc

dashboard_bp = Blueprint("dashboard", __name__)


@dashboard_bp.route("/metrics", methods=["GET"])
@jwt_required()
def get_metrics():
    """Get model performance metrics and current threshold info."""
    metrics = engine.get_metrics()
    threshold = engine.get_threshold_info()

    return jsonify({
        "model_metrics": metrics,
        "threshold_info": threshold,
        "models_loaded": engine.loaded,
    }), 200


@dashboard_bp.route("/geo", methods=["GET"])
@jwt_required()
def get_geo_data():
    """Get geographic data for all attack logs (for map visualization)."""
    attacks = AttackLog.query.filter(
        AttackLog.final_label == "attack",
        AttackLog.latitude.isnot(None),
        AttackLog.longitude.isnot(None),
    ).order_by(desc(AttackLog.timestamp)).limit(500).all()

    geo_points = []
    for log in attacks:
        geo_points.append({
            "id": log.id,
            "lat": log.latitude,
            "lng": log.longitude,
            "country": log.country,
            "city": log.city,
            "attack_type": log.attack_type,
            "weighted_score": log.weighted_score,
            "timestamp": log.timestamp.isoformat(),
            "src_ip": log.src_ip,
        })

    return jsonify({"geo_data": geo_points, "total": len(geo_points)}), 200


@dashboard_bp.route("/recent", methods=["GET"])
@jwt_required()
def get_recent():
    """Get the 50 most recent predictions for initial dashboard load."""
    recent = AttackLog.query.order_by(desc(AttackLog.timestamp)).limit(50).all()

    return jsonify({
        "predictions": [log.to_dict() for log in recent],
    }), 200


@dashboard_bp.route("/summary", methods=["GET"])
@jwt_required()
def get_summary():
    """Get a dashboard summary with key statistics."""
    total = AttackLog.query.count()
    attacks = AttackLog.query.filter(AttackLog.final_label == "attack").count()

    # Recent 24h stats
    from datetime import datetime, timedelta, timezone
    since = datetime.now(timezone.utc) - timedelta(hours=24)
    recent_total = AttackLog.query.filter(AttackLog.timestamp >= since).count()
    recent_attacks = AttackLog.query.filter(
        AttackLog.final_label == "attack",
        AttackLog.timestamp >= since
    ).count()

    # Average weighted score
    avg_score = db.session.query(
        db.func.avg(AttackLog.weighted_score)
    ).scalar() or 0

    return jsonify({
        "total_predictions": total,
        "total_attacks": attacks,
        "total_normal": total - attacks,
        "attack_rate": round(attacks / max(total, 1) * 100, 2),
        "recent_24h": {
            "total": recent_total,
            "attacks": recent_attacks,
        },
        "avg_weighted_score": round(float(avg_score), 4),
        "models_loaded": engine.loaded,
    }), 200
