import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { connected } = useSocket();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="sidebar">
      {/* Brand */}
      <div className="sidebar-brand">
        <div className="brand-icon">🛡️</div>
        <div>
          <h1>NIDS</h1>
          <div className="brand-subtitle">Intrusion Detection</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <div className="nav-section-title">Monitoring</div>

        <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} end>
          <span className="nav-icon">📊</span>
          <span>Dashboard</span>
        </NavLink>

        <NavLink to="/logs" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <span className="nav-icon">📋</span>
          <span>Attack Logs</span>
        </NavLink>

        <NavLink to="/geo" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <span className="nav-icon">🌍</span>
          <span>GeoIP Map</span>
        </NavLink>

        <div className="nav-section-title">Analysis</div>

        <NavLink to="/explain" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <span className="nav-icon">🔬</span>
          <span>SHAP Explainer</span>
        </NavLink>

        <NavLink to="/metrics" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <span className="nav-icon">📈</span>
          <span>Model Metrics</span>
        </NavLink>

        <div className="nav-section-title">Settings</div>

        <NavLink to="/settings" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <span className="nav-icon">⚙️</span>
          <span>Settings & 2FA</span>
        </NavLink>

        {/* Connection Status */}
        <div style={{ marginTop: 'auto', padding: '12px 8px' }}>
          <div className={`status-badge ${connected ? 'online' : 'offline'}`}>
            <span className="status-dot"></span>
            {connected ? 'Live Connected' : 'Disconnected'}
          </div>
        </div>
      </nav>

      {/* User Info */}
      {user && (
        <div className="sidebar-footer">
          <div className="sidebar-user">
            <img
              src={user.picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=06d6a0&color=0a0e1a`}
              alt={user.name}
            />
            <div className="user-info">
              <div className="user-name">{user.name}</div>
              <div className="user-email">{user.email}</div>
            </div>
            <button
              className="btn btn-icon btn-secondary"
              onClick={handleLogout}
              title="Logout"
              style={{ fontSize: '0.9rem', flexShrink: 0 }}
            >
              🚪
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
