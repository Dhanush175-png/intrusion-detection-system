"""
NIDS Backend — Entry Point
Run with: python run.py
"""
from app import create_app, socketio

app = create_app()

if __name__ == "__main__":
    print("\n" + "=" * 60)                  
    print("  [NIDS] Backend Server Starting...")
    print("  [API]  http://localhost:5000/api")
    print("  [WS]   ws://localhost:5000")
    print("=" * 60 + "\n")

    socketio.run(app, host="0.0.0.0", port=5000, debug=True, use_reloader=False, allow_unsafe_werkzeug=True)
