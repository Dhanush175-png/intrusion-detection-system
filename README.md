# 🛡️ Intelligent Network Intrusion Detection System (NIDS)

**Machine Learning-Powered Cyber Threat Detection with Real-Time Dashboard**

A hybrid ML system combining **Random Forest** (supervised) and **Isolation Forest** (unsupervised) to detect both known and zero-day network attacks, with a modern React dashboard for real-time monitoring.

---

## 📋 Features

- **Hybrid ML Detection**: Random Forest for known attacks + Isolation Forest for anomaly/zero-day detection
- **Weighted Attack Scoring**: Dynamic threshold combining both model outputs
- **Real-Time Dashboard**: Live traffic monitoring via WebSocket (Socket.IO)
- **SHAP Explainability**: Feature-level explanations for every prediction
- **GeoIP Visualization**: World map showing attack source locations
- **Google OAuth + 2FA**: Secure authentication with Google Sign-In and TOTP
- **Model Metrics**: Live accuracy, precision, recall, F1-score tracking
- **Attack Logs**: Searchable, filterable log of all predictions

---

## 🏗️ System Architecture

```
┌─────────────────┐       ┌──────────────────────┐       ┌────────────────┐
│   React Frontend│◄─────►│  Flask Backend (API)  │◄─────►│  SQLite DB     │
│   (Vite + React)│  REST │  + Flask-SocketIO     │       │  (Users, Logs) │
│                 │◄═════►│                       │       └────────────────┘
│   - Dashboard   │  WS   │  ML Engine:           │       ┌────────────────┐
│   - Auth Flow   │       │  ├─ Random Forest     │◄─────►│  Saved Models  │
│   - GeoIP Map   │       │  ├─ Isolation Forest   │       │  (.joblib)     │
│   - SHAP Charts │       │  └─ Weighted Scorer   │       └────────────────┘
└─────────────────┘       └──────────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites
- **Python 3.10+**
- **Node.js 18+**
- **npm**

### 1. Backend Setup

```bash
cd backend

# Install Python dependencies
pip install -r requirements.txt

# Train ML models (generates synthetic data if NSL-KDD not available)
python ml/train_model.py

# Start the Flask server
python run.py
# Server starts at http://localhost:5000
```

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
# Dashboard at http://localhost:5173
```

### 3. Usage
1. Open http://localhost:5173 in your browser
2. Click **"Demo Login"** (or configure Google OAuth)
3. Click **"Simulate Traffic"** to generate demo network data
4. Watch real-time predictions appear on the dashboard!

---

## 🧠 ML Model Details

### Hybrid Scoring Formula
```
weighted_score = α × RF_probability + (1−α) × IF_anomaly_score
is_attack = weighted_score > dynamic_threshold
```

| Parameter | Value | Description |
|-----------|-------|-------------|
| α (alpha) | 0.6 | Weight for Random Forest output |
| Dynamic Threshold | μ + 2σ | Adapts based on recent prediction scores |

### Dataset
- **NSL-KDD** (if available) or auto-generated synthetic data
- **41 features**: protocol type, service, flag, duration, bytes, etc.
- **5 classes**: Normal, DoS, Probe, R2L, U2R

### Model Performance (Synthetic Data)
| Metric | Score |
|--------|-------|
| Accuracy | 99.5% |
| Precision | 99.5% |
| Recall | 99.5% |
| F1-Score | 99.5% |

---

## 🔐 Authentication

### Google OAuth 2.0
1. Create a project at [Google Cloud Console](https://console.cloud.google.com)
2. Enable OAuth 2.0 and create credentials
3. Set `GOOGLE_CLIENT_ID` in both `backend/.env` and `frontend/.env`

### Two-Factor Authentication (2FA)
- Uses **TOTP** (Time-based One-Time Password) via `pyotp`
- Compatible with **Google Authenticator**, Authy, etc.
- QR code setup flow built into the Settings page

---

## 📁 Project Structure

```
NIDS-PROJECT/
├── backend/
│   ├── app/
│   │   ├── __init__.py          # Flask app factory
│   │   ├── models/              # SQLAlchemy models
│   │   ├── routes/              # API endpoints (auth, predict, logs, dashboard)
│   │   ├── services/            # ML engine, GeoIP
│   │   ├── sockets/             # SocketIO event handlers
│   │   └── utils/               # Helpers
│   ├── ml/
│   │   ├── train_model.py       # Training pipeline
│   │   └── saved_models/        # Trained model files
│   ├── requirements.txt
│   └── run.py                   # Entry point
│
├── frontend/
│   ├── src/
│   │   ├── components/          # React components
│   │   │   ├── Auth/            # Login, 2FA
│   │   │   ├── Dashboard/       # Charts, maps, feeds
│   │   │   └── Layout/          # Sidebar, header
│   │   ├── context/             # Auth & Socket contexts
│   │   ├── pages/               # Page components
│   │   ├── services/            # API client (Axios)
│   │   ├── App.jsx              # Router + providers
│   │   └── index.css            # Design system
│   └── package.json
│
└── README.md
```

---

## 🔄 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/google` | POST | Google OAuth login |
| `/api/auth/verify-2fa` | POST | Verify TOTP code |
| `/api/auth/setup-2fa` | POST | Generate 2FA QR code |
| `/api/predict` | POST | Run ML prediction on features |
| `/api/simulate` | POST | Generate demo traffic |
| `/api/logs` | GET | Paginated attack logs |
| `/api/logs/stats` | GET | Aggregate statistics |
| `/api/dashboard/metrics` | GET | Model metrics |
| `/api/dashboard/geo` | GET | GeoIP attack data |
| `/api/dashboard/summary` | GET | Dashboard summary |

---

## 🎓 Viva Preparation Topics

1. **System Architecture**: Frontend ↔ Backend ↔ ML ↔ Database
2. **ML Pipeline**: Data → Preprocess → Train → Evaluate → Save → Serve
3. **Hybrid Model**: Why combine supervised + unsupervised learning
4. **SHAP**: Game-theoretic explainability for model transparency
5. **Real-time**: WebSocket vs polling, Socket.IO architecture
6. **Security**: OAuth 2.0 flow, TOTP 2FA, JWT sessions
7. **vs Traditional IDS**: ML adaptability vs signature rigidity
8. **Future Work**: Deep learning, federated learning, cloud deployment

---

## 📜 License

This project is built for educational purposes as a final year project.
