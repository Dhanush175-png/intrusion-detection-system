import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Sidebar from './Sidebar';
import Header from './Header';

const PAGE_TITLES = {
  '/': 'Dashboard',
  '/logs': 'Attack Logs',
  '/geo': 'GeoIP Visualization',
  '/explain': 'SHAP Explainability',
  '/metrics': 'Model Metrics',
  '/settings': 'Settings & Security',
};

export default function Layout({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="loading-overlay" style={{ minHeight: '100vh' }}>
        <div className="spinner"></div>
        <p>Loading NIDS Dashboard...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const title = PAGE_TITLES[location.pathname] || 'NIDS';

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <Header title={title} />
        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  );
}
