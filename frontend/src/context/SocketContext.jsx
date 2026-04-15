import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export function SocketProvider({ children }) {
  const { token, isAuthenticated } = useAuth();
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [predictions, setPredictions] = useState([]);
  const [metrics, setMetrics] = useState({
    accuracy: 0,
    precision: 0,
    recall: 0,
    f1_score: 0,
  });
  const [threshold, setThreshold] = useState({
    current_threshold: 0.5,
    mean_score: 0,
    std_score: 0,
    window_size: 0,
  });
  const [modelsLoaded, setModelsLoaded] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;

    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      auth: { token },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('🔌 SocketIO connected');
      setConnected(true);
      socket.emit('request_initial_data');
    });

    socket.on('disconnect', () => {
      console.log('📴 SocketIO disconnected');
      setConnected(false);
    });

    socket.on('connection_status', (data) => {
      console.log('📡 Status:', data.message);
    });

    socket.on('initial_data', (data) => {
      if (data.predictions) {
        setPredictions(data.predictions);
      }
      if (data.metrics) {
        setMetrics(data.metrics);
      }
      if (data.threshold) {
        setThreshold(data.threshold);
      }
      setModelsLoaded(data.models_loaded ?? false);
    });

    socket.on('new_prediction', (prediction) => {
      setPredictions((prev) => [prediction, ...prev].slice(0, 100));
    });

    socket.on('metrics_update', (newMetrics) => {
      setMetrics(newMetrics);
    });

    socket.on('threshold_update', (newThreshold) => {
      setThreshold(newThreshold);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated, token]);

  const clearPredictions = useCallback(() => {
    setPredictions([]);
  }, []);

  const value = {
    socket: socketRef.current,
    connected,
    predictions,
    metrics,
    threshold,
    modelsLoaded,
    clearPredictions,
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used within SocketProvider');
  return ctx;
}

export default SocketContext;
