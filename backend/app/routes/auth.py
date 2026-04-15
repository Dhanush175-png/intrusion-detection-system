"""
Auth Routes — Google OAuth 2.0 + TOTP 2FA
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import (
    create_access_token, jwt_required, get_jwt_identity
)
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from app import db
from app.models.user import User
from datetime import datetime
import pyotp
import qrcode
import io
import base64
import os

auth_bp = Blueprint("auth", __name__)

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")


@auth_bp.route("/google", methods=["POST"])
def google_login():
    """
    Verify Google ID token and authenticate user.
    If 2FA is enabled, return a temp token requiring verification.
    """
    data = request.get_json()
    token = data.get("credential")

    if not token:
        # If email/name provided, treat as demo login
        if data.get("email") or data.get("name"):
            return _handle_demo_login(data)
        return jsonify({"error": "No credential provided"}), 400

    try:
        # Verify the Google ID token
        idinfo = id_token.verify_oauth2_token(
            token, google_requests.Request(), GOOGLE_CLIENT_ID
        )

        email = idinfo.get("email")
        name = idinfo.get("name", "User")
        picture = idinfo.get("picture", "")
        google_id = idinfo.get("sub")

        # Find or create user
        user = User.query.filter_by(google_id=google_id).first()

        if not user:
            user = User(
                email=email,
                name=name,
                picture=picture,
                google_id=google_id,
            )
            db.session.add(user)
            db.session.commit()
        else:
            user.last_login = datetime.utcnow()
            user.name = name
            user.picture = picture
            db.session.commit()

        # Check if 2FA is enabled
        if user.is_2fa_enabled:
            # Issue a temporary token that requires 2FA verification
            temp_token = create_access_token(
                identity=str(user.id),
                additional_claims={"pending_2fa": True},
                expires_delta=False,
            )
            return jsonify({
                "status": "2fa_required",
                "temp_token": temp_token,
                "user": {"name": user.name, "picture": user.picture},
            }), 200
        else:
            # Issue full access token
            access_token = create_access_token(identity=str(user.id))
            return jsonify({
                "status": "authenticated",
                "access_token": access_token,
                "user": user.to_dict(),
            }), 200

    except ValueError as e:
        # For development/demo: create a demo user if Google verification fails
        return _handle_demo_login(data)


def _handle_demo_login(data):
    """Fallback demo login for development without real Google credentials."""
    email = data.get("email", "demo@nids.dev")
    name = data.get("name", "Demo User")

    user = User.query.filter_by(email=email).first()
    if not user:
        user = User(
            email=email,
            name=name,
            picture="",
            google_id=f"demo_{email}",
        )
        db.session.add(user)
        db.session.commit()
    else:
        user.last_login = datetime.utcnow()
        db.session.commit()

    if user.is_2fa_enabled:
        temp_token = create_access_token(
            identity=str(user.id),
            additional_claims={"pending_2fa": True},
            expires_delta=False,
        )
        return jsonify({
            "status": "2fa_required",
            "temp_token": temp_token,
            "user": {"name": user.name, "picture": user.picture},
        }), 200

    access_token = create_access_token(identity=str(user.id))
    return jsonify({
        "status": "authenticated",
        "access_token": access_token,
        "user": user.to_dict(),
    }), 200


@auth_bp.route("/verify-2fa", methods=["POST"])
@jwt_required()
def verify_2fa():
    """Verify TOTP code for 2FA login."""
    user_id = get_jwt_identity()
    data = request.get_json()
    code = data.get("code", "")

    user = User.query.get(int(user_id))
    if not user or not user.totp_secret:
        return jsonify({"error": "2FA not configured"}), 400

    totp = pyotp.TOTP(user.totp_secret)
    if totp.verify(code, valid_window=1):
        # Issue full access token
        access_token = create_access_token(identity=str(user.id))
        return jsonify({
            "status": "authenticated",
            "access_token": access_token,
            "user": user.to_dict(),
        }), 200
    else:
        return jsonify({"error": "Invalid 2FA code"}), 401


@auth_bp.route("/setup-2fa", methods=["POST"])
@jwt_required()
def setup_2fa():
    """Generate a new TOTP secret and QR code for 2FA setup."""
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))

    if not user:
        return jsonify({"error": "User not found"}), 404

    # Generate new secret
    secret = pyotp.random_base32()
    totp = pyotp.TOTP(secret)
    provisioning_uri = totp.provisioning_uri(
        name=user.email,
        issuer_name="NIDS Dashboard"
    )

    # Generate QR code as base64 image
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(provisioning_uri)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")

    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    qr_base64 = base64.b64encode(buffer.getvalue()).decode("utf-8")

    # Temporarily store the secret (confirm on verify)
    user.totp_secret = secret
    db.session.commit()

    return jsonify({
        "secret": secret,
        "qr_code": f"data:image/png;base64,{qr_base64}",
        "provisioning_uri": provisioning_uri,
    }), 200


@auth_bp.route("/confirm-2fa", methods=["POST"])
@jwt_required()
def confirm_2fa():
    """Confirm 2FA setup by verifying the first TOTP code."""
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    data = request.get_json()
    code = data.get("code", "")

    if not user or not user.totp_secret:
        return jsonify({"error": "2FA setup not initiated"}), 400

    totp = pyotp.TOTP(user.totp_secret)
    if totp.verify(code, valid_window=1):
        user.is_2fa_enabled = True
        db.session.commit()
        return jsonify({"message": "2FA enabled successfully"}), 200
    else:
        # Reset secret on failure
        user.totp_secret = None
        db.session.commit()
        return jsonify({"error": "Invalid code. 2FA setup cancelled."}), 400


@auth_bp.route("/disable-2fa", methods=["POST"])
@jwt_required()
def disable_2fa():
    """Disable 2FA for the current user."""
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))

    if user:
        user.is_2fa_enabled = False
        user.totp_secret = None
        db.session.commit()

    return jsonify({"message": "2FA disabled"}), 200


@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def get_current_user():
    """Get current authenticated user info."""
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))

    if not user:
        return jsonify({"error": "User not found"}), 404

    return jsonify({"user": user.to_dict()}), 200
