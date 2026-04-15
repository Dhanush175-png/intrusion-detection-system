import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

function LoginContent() {
  const { handleGoogleSuccess, handleDemoLogin, requires2FA, verify2FA } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [totpCode, setTotpCode] = useState(['', '', '', '', '', '']);
  const [show2FA, setShow2FA] = useState(false);

  const onGoogleSuccess = async (credentialResponse) => {
    setLoading(true);
    setError('');
    const result = await handleGoogleSuccess(credentialResponse);
    setLoading(false);

    if (result.requires2FA) {
      setShow2FA(true);
    } else if (result.success) {
      navigate('/');
    } else if (result.error) {
      setError(result.error);
    }
  };

  const onDemoLogin = async () => {
    setLoading(true);
    setError('');
    const result = await handleDemoLogin();
    setLoading(false);

    if (result.requires2FA) {
      setShow2FA(true);
    } else if (result.success) {
      navigate('/');
    } else if (result.error) {
      setError(result.error);
    }
  };

  const handleTotpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newCode = [...totpCode];
    newCode[index] = value.slice(-1);
    setTotpCode(newCode);

    // Auto-focus next input
    if (value && index < 5) {
      const next = document.querySelector(`.totp-input-${index + 1}`);
      if (next) next.focus();
    }

    // Auto-submit when all digits entered
    if (newCode.every(d => d !== '')) {
      handleVerify2FA(newCode.join(''));
    }
  };

  const handleTotpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !totpCode[index] && index > 0) {
      const prev = document.querySelector(`.totp-input-${index - 1}`);
      if (prev) prev.focus();
    }
  };

  const handleVerify2FA = async (code) => {
    setLoading(true);
    setError('');
    const result = await verify2FA(code);
    setLoading(false);

    if (result.success) {
      navigate('/');
    } else {
      setError(result.error);
      setTotpCode(['', '', '', '', '', '']);
    }
  };

  if (show2FA || requires2FA) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="login-logo">🔐</div>
          <h1>Two-Factor Auth</h1>
          <p className="login-subtitle">
            Enter the 6-digit code from your Google Authenticator app
          </p>

          <div className="twofa-input">
            {totpCode.map((digit, i) => (
              <input
                key={i}
                className={`totp-input-${i}`}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleTotpChange(i, e.target.value)}
                onKeyDown={(e) => handleTotpKeyDown(i, e)}
                autoFocus={i === 0}
              />
            ))}
          </div>

          {error && (
            <p style={{ color: 'var(--accent-red)', fontSize: '0.85rem', marginBottom: 16 }}>
              ⚠️ {error}
            </p>
          )}

          {loading && <div className="spinner" style={{ margin: '16px auto' }}></div>}

          <button
            className="btn btn-secondary"
            onClick={() => { setShow2FA(false); setTotpCode(['', '', '', '', '', '']); }}
            style={{ marginTop: 8 }}
          >
            ← Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">🛡️</div>
        <h1>NIDS Dashboard</h1>
        <p className="login-subtitle">
          Intelligent Network Intrusion Detection System<br />
          Sign in to access the security dashboard
        </p>

        {error && (
          <p style={{ color: 'var(--accent-red)', fontSize: '0.85rem', marginBottom: 16 }}>
            ⚠️ {error}
          </p>
        )}

        {/* Google Sign-In */}
        {GOOGLE_CLIENT_ID ? (
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
            <GoogleLogin
              onSuccess={onGoogleSuccess}
              onError={() => setError('Google Sign-In failed')}
              theme="filled_blue"
              size="large"
              width="380"
              text="signin_with"
            />
          </div>
        ) : (
          <div style={{
            padding: '12px',
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            borderRadius: 'var(--radius-md)',
            marginBottom: 16,
            fontSize: '0.78rem',
            color: 'var(--accent-orange)',
          }}>
            ⚠️ Google OAuth not configured. Set VITE_GOOGLE_CLIENT_ID in .env
          </div>
        )}

        <div style={{
          display: 'flex', alignItems: 'center', gap: 12,
          margin: '16px 0', color: 'var(--text-muted)', fontSize: '0.8rem'
        }}>
          <div style={{ flex: 1, height: 1, background: 'var(--border-color)' }} />
          <span>or</span>
          <div style={{ flex: 1, height: 1, background: 'var(--border-color)' }} />
        </div>

        {/* Demo Login */}
        <button
          className="google-btn"
          onClick={onDemoLogin}
          disabled={loading}
          style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
        >
          {loading ? '⏳ Signing in...' : '🚀 Demo Login (No Google Required)'}
        </button>

        <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 16 }}>
          Protected by Google OAuth 2.0 + TOTP Two-Factor Authentication
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  if (GOOGLE_CLIENT_ID) {
    return (
      <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
        <LoginContent />
      </GoogleOAuthProvider>
    );
  }
  return <LoginContent />;
}
