import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// JWT interceptor — attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('nids_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor — handle 401 (expired token)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('nids_token');
      localStorage.removeItem('nids_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// --- Auth API ---
export const authAPI = {
  googleLogin: (credential) =>
    api.post('/auth/google', { credential }),

  demoLogin: (email = 'demo@nids.dev', name = 'Demo User') =>
    api.post('/auth/google', { email, name }),

  verify2FA: (code, tempToken) =>
    api.post('/auth/verify-2fa', { code }, {
      headers: { Authorization: `Bearer ${tempToken}` },
    }),

  setup2FA: () => api.post('/auth/setup-2fa'),

  confirm2FA: (code) => api.post('/auth/confirm-2fa', { code }),

  disable2FA: () => api.post('/auth/disable-2fa'),

  getMe: () => api.get('/auth/me'),
};

// --- Prediction API ---
export const predictionAPI = {
  predict: (features) => api.post('/predict', features),

  simulate: (count = 5) => api.post('/simulate', { count }),
};

// --- Logs API ---
export const logsAPI = {
  getLogs: (params = {}) =>
    api.get('/logs', { params }),

  getLogStats: () => api.get('/logs/stats'),

  getLogDetail: (id) => api.get(`/logs/${id}`),

  clearLogs: () => api.delete('/logs/clear'),
};

// --- Dashboard API ---
export const dashboardAPI = {
  getMetrics: () => api.get('/dashboard/metrics'),

  getGeoData: () => api.get('/dashboard/geo'),

  getRecent: () => api.get('/dashboard/recent'),

  getSummary: () => api.get('/dashboard/summary'),
};

export default api;
