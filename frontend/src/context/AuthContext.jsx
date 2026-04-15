import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('nids_token'));
  const [loading, setLoading] = useState(true);
  const [requires2FA, setRequires2FA] = useState(false);
  const [tempToken, setTempToken] = useState(null);

  // Check stored token on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('nids_user');
    if (token && storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        logout();
      }
    }
    setLoading(false);
  }, []);

  const handleGoogleSuccess = useCallback(async (credentialResponse) => {
    try {
      const res = await authAPI.googleLogin(credentialResponse.credential);
      const data = res.data;

      if (data.status === '2fa_required') {
        setRequires2FA(true);
        setTempToken(data.temp_token);
        return { requires2FA: true };
      }

      // Fully authenticated
      localStorage.setItem('nids_token', data.access_token);
      localStorage.setItem('nids_user', JSON.stringify(data.user));
      setToken(data.access_token);
      setUser(data.user);
      setRequires2FA(false);
      return { success: true };
    } catch (err) {
      console.error('Google login error:', err);
      return { error: err.response?.data?.error || 'Login failed' };
    }
  }, []);

  const handleDemoLogin = useCallback(async () => {
    try {
      const res = await authAPI.demoLogin();
      const data = res.data;

      if (data.status === '2fa_required') {
        setRequires2FA(true);
        setTempToken(data.temp_token);
        return { requires2FA: true };
      }

      localStorage.setItem('nids_token', data.access_token);
      localStorage.setItem('nids_user', JSON.stringify(data.user));
      setToken(data.access_token);
      setUser(data.user);
      return { success: true };
    } catch (err) {
      console.error('Demo login error:', err);
      return { error: err.response?.data?.error || 'Login failed' };
    }
  }, []);

  const verify2FA = useCallback(async (code) => {
    try {
      const res = await authAPI.verify2FA(code, tempToken);
      const data = res.data;

      localStorage.setItem('nids_token', data.access_token);
      localStorage.setItem('nids_user', JSON.stringify(data.user));
      setToken(data.access_token);
      setUser(data.user);
      setRequires2FA(false);
      setTempToken(null);
      return { success: true };
    } catch (err) {
      return { error: err.response?.data?.error || 'Invalid code' };
    }
  }, [tempToken]);

  const logout = useCallback(() => {
    localStorage.removeItem('nids_token');
    localStorage.removeItem('nids_user');
    setToken(null);
    setUser(null);
    setRequires2FA(false);
    setTempToken(null);
  }, []);

  const value = {
    user,
    token,
    loading,
    requires2FA,
    isAuthenticated: !!token && !!user,
    handleGoogleSuccess,
    handleDemoLogin,
    verify2FA,
    logout,
    setUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export default AuthContext;
