"""
Log Routes — Query and manage attack logs
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from app import db
from app.models.attack_log import AttackLog
from sqlalchemy import desc

logs_bp = Blueprint("logs", __name__)


@logs_bp.route("/logs", methods=["GET"])
@jwt_required()
def get_logs():
    """
    Get paginated attack logs with optional filtering.

    Query params:
        page (int): Page number (default: 1)
        per_page (int): Items per page (default: 20, max: 100)
        label (str): Filter by final_label ("attack" or "normal")
        attack_type (str): Filter by attack type
    """
    page = request.args.get("page", 1, type=int)
    per_page = min(request.args.get("per_page", 20, type=int), 100)
    label = request.args.get("label")
    attack_type = request.args.get("attack_type")

    query = AttackLog.query

    if label:
        query = query.filter(AttackLog.final_label == label)
    if attack_type:
        query = query.filter(AttackLog.attack_type == attack_type)

    query = query.order_by(desc(AttackLog.timestamp))
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)

    return jsonify({
        "logs": [log.to_dict() for log in pagination.items],
        "total": pagination.total,
        "pages": pagination.pages,
        "current_page": page,
        "per_page": per_page,
        "has_next": pagination.has_next,
        "has_prev": pagination.has_prev,
    }), 200


@logs_bp.route("/logs/stats", methods=["GET"])
@jwt_required()
def get_log_stats():
    """Get aggregate statistics from attack logs."""
    total = AttackLog.query.count()
    attacks = AttackLog.query.filter(AttackLog.final_label == "attack").count()
    normal = AttackLog.query.filter(AttackLog.final_label == "normal").count()

    # Attack type breakdown
    attack_types = db.session.query(
        AttackLog.attack_type,
        db.func.count(AttackLog.id)
    ).group_by(AttackLog.attack_type).all()

    # Country breakdown (top 10)
    countries = db.session.query(
        AttackLog.country,
        db.func.count(AttackLog.id)
    ).filter(
        AttackLog.final_label == "attack"
    ).group_by(AttackLog.country).order_by(
        desc(db.func.count(AttackLog.id))
    ).limit(10).all()

    return jsonify({
        "total": total,
        "attacks": attacks,
        "normal": normal,
        "attack_rate": round(attacks / max(total, 1) * 100, 2),
        "attack_types": {t: c for t, c in attack_types},
        "top_countries": {c: n for c, n in countries if c},
    }), 200


@logs_bp.route("/logs/<int:log_id>", methods=["GET"])
@jwt_required()
def get_log_detail(log_id):
    """Get a single log entry with full SHAP values."""
    log = AttackLog.query.get_or_404(log_id)
    return jsonify(log.to_dict()), 200


@logs_bp.route("/logs/clear", methods=["DELETE"])
@jwt_required()
def clear_logs():
    """Clear all attack logs (admin action)."""
    count = AttackLog.query.delete()
    db.session.commit()
    return jsonify({"message": f"Deleted {count} log entries"}), 200
