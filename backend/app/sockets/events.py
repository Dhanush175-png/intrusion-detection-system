"""
SocketIO Events — Real-time communication handlers
"""
from flask_socketio import emit
from flask_jwt_extended import decode_token
from app import socketio


@socketio.on("connect")
def handle_connect(auth=None):
    """
    Handle client connection.
    Optionally validate JWT from auth data.
    """
    print("[SOCKET] Client connected")
    emit("connection_status", {"status": "connected", "message": "Welcome to NIDS real-time feed"})


@socketio.on("disconnect")
def handle_disconnect():
    """Handle client disconnection."""
    print("[SOCKET] Client disconnected")


@socketio.on("request_initial_data")
def handle_initial_data():
    """
    Client requests initial dashboard data upon connection.
    Send the last 50 predictions and current metrics.
    """
    from app.models.attack_log import AttackLog
    from app.services.ml_engine import engine
    from sqlalchemy import desc

    recent = AttackLog.query.order_by(desc(AttackLog.timestamp)).limit(50).all()
    predictions = [log.to_dict() for log in recent]

    metrics = engine.get_metrics()
    threshold = engine.get_threshold_info()

    emit("initial_data", {
        "predictions": predictions,
        "metrics": metrics,
        "threshold": threshold,
        "models_loaded": engine.loaded,
    })


@socketio.on("ping_server")
def handle_ping():
    """Simple ping-pong for connection health check."""
    emit("pong_server", {"status": "alive"})
