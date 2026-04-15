import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Layout from './components/Layout/Layout';
import LoginPage from './components/Auth/LoginPage';
import DashboardPage from './pages/DashboardPage';
import LogsPage from './pages/LogsPage';
import GeoPage from './pages/GeoPage';
import ExplainPage from './pages/ExplainPage';
import MetricsPage from './pages/MetricsPage';
import SettingsPage from './pages/SettingsPage';

function AppRoutes() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/"
        element={<Layout><DashboardPage /></Layout>}
      />
      <Route
        path="/logs"
        element={<Layout><LogsPage /></Layout>}
      />
      <Route
        path="/geo"
        element={<Layout><GeoPage /></Layout>}
      />
      <Route
        path="/explain"
        element={<Layout><ExplainPage /></Layout>}
      />
      <Route
        path="/metrics"
        element={<Layout><MetricsPage /></Layout>}
      />
      <Route
        path="/settings"
        element={<Layout><SettingsPage /></Layout>}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <AppRoutes />
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
