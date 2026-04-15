import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';

export default function SettingsPage() {
  const { user, setUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [qrCode, setQrCode] = useState(null);
  const [setupCode, setSetupCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showSetup, setShowSetup] = useState(false);

  const handleSetup2FA = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authAPI.setup2FA();
      setQrCode(res.data.qr_code);
      setShowSetup(true);
    } catch (err) {
      setError('Failed to generate 2FA setup');
    }
    setLoading(false);
  };

  const handleConfirm2FA = async () => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      await authAPI.confirm2FA(setupCode);
      setMessage('✅ 2FA enabled successfully!');
      setShowSetup(false);
      setQrCode(null);
      setSetupCode('');
      setUser(prev => ({ ...prev, is_2fa_enabled: true }));
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid code');
    }
    setLoading(false);
  };

  const handleDisable2FA = async () => {
    if (!confirm('Are you sure you want to disable 2FA?')) return;
    setLoading(true);
    try {
      await authAPI.disable2FA();
      setMessage('2FA has been disabled');
      setUser(prev => ({ ...prev, is_2fa_enabled: false }));
    } catch (err) {
      setError('Failed to disable 2FA');
    }
    setLoading(false);
  };

  return (
    <div>
      {/* User Profile */}
      <div className="panel" style={{ marginBottom: 'var(--space-md)' }}>
        <div className="panel-header">
          <h3>👤 Profile</h3>
        </div>
        <div className="panel-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <img
              src={user?.picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'U')}&background=06d6a0&color=0a0e1a&size=80`}
              alt={user?.name}
              style={{
                width: 80, height: 80, borderRadius: 'var(--radius-lg)',
                border: '3px solid var(--accent-cyan)',
              }}
            />
            <div>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 700 }}>{user?.name}</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{user?.email}</p>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginTop: 4 }}>
                Member since {new Date(user?.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2FA Settings */}
      <div className="panel">
        <div className="panel-header">
          <h3>🔐 Two-Factor Authentication (2FA)</h3>
          <span className={`status-badge ${user?.is_2fa_enabled ? 'online' : 'offline'}`}>
            <span className="status-dot"></span>
            {user?.is_2fa_enabled ? 'Enabled' : 'Disabled'}
          </span>
        </div>
        <div className="panel-body">
          {message && (
            <div style={{
              padding: 12, background: 'rgba(34, 197, 94, 0.1)',
              border: '1px solid rgba(34, 197, 94, 0.3)',
              borderRadius: 'var(--radius-md)', marginBottom: 16,
              color: 'var(--accent-green)', fontSize: '0.85rem',
            }}>
              {message}
            </div>
          )}

          {error && (
            <div style={{
              padding: 12, background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: 'var(--radius-md)', marginBottom: 16,
              color: 'var(--accent-red)', fontSize: '0.85rem',
            }}>
              ⚠️ {error}
            </div>
          )}

          {!user?.is_2fa_enabled ? (
            <>
              <p style={{ color: 'var(--text-secondary)', marginBottom: 16, fontSize: '0.88rem' }}>
                Add an extra layer of security to your account by enabling Two-Factor Authentication
                with Google Authenticator.
              </p>

              {!showSetup ? (
                <button className="btn btn-primary" onClick={handleSetup2FA} disabled={loading}>
                  {loading ? '⏳ Generating...' : '🔐 Enable 2FA'}
                </button>
              ) : (
                <div>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: 12, fontSize: '0.85rem' }}>
                    1. Install <strong>Google Authenticator</strong> on your phone<br />
                    2. Scan the QR code below<br />
                    3. Enter the 6-digit code to verify
                  </p>

                  {qrCode && (
                    <div style={{
                      display: 'flex', justifyContent: 'center',
                      margin: '20px 0', padding: 20,
                      background: 'white', borderRadius: 'var(--radius-md)',
                      width: 'fit-content', marginLeft: 'auto', marginRight: 'auto',
                    }}>
                      <img src={qrCode} alt="2FA QR Code" style={{ width: 200, height: 200 }} />
                    </div>
                  )}

                  <div style={{ maxWidth: 300, margin: '16px auto' }}>
                    <div className="form-group">
                      <label className="form-label">Verification Code</label>
                      <input
                        className="form-input"
                        type="text"
                        placeholder="Enter 6-digit code"
                        value={setupCode}
                        onChange={(e) => setSetupCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        style={{ textAlign: 'center', fontSize: '1.2rem', fontFamily: 'var(--font-mono)', letterSpacing: 8 }}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        className="btn btn-primary"
                        onClick={handleConfirm2FA}
                        disabled={loading || setupCode.length !== 6}
                        style={{ flex: 1 }}
                      >
                        ✅ Verify & Enable
                      </button>
                      <button
                        className="btn btn-secondary"
                        onClick={() => { setShowSetup(false); setQrCode(null); }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <p style={{ color: 'var(--text-secondary)', marginBottom: 16, fontSize: '0.88rem' }}>
                ✅ Two-Factor Authentication is currently <strong style={{ color: 'var(--accent-green)' }}>enabled</strong>.
                You'll need your Google Authenticator code each time you sign in.
              </p>
              <button className="btn btn-danger" onClick={handleDisable2FA} disabled={loading}>
                🗑️ Disable 2FA
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
