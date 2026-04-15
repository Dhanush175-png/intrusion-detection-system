import { useSocket } from '../../context/SocketContext';
import { predictionAPI } from '../../services/api';
import { useState } from 'react';

export default function Header({ title }) {
  const { connected, predictions } = useSocket();
  const [simulating, setSimulating] = useState(false);

  const handleSimulate = async () => {
    setSimulating(true);
    try {
      await predictionAPI.simulate(10);
    } catch (err) {
      console.error('Simulation error:', err);
    }
    setSimulating(false);
  };

  const attackCount = predictions.filter(p => p.final_label === 'attack').length;

  return (
    <header className="header">
      <div className="header-left">
        <h2>{title || 'Dashboard'}</h2>
        {attackCount > 0 && (
          <span className="attack-badge dos" style={{ marginLeft: 8 }}>
            {attackCount} Threats Detected
          </span>
        )}
      </div>

      <div className="header-right">
        <button
          className="btn btn-primary btn-sm"
          onClick={handleSimulate}
          disabled={simulating}
        >
          {simulating ? '⏳ Simulating...' : '🔄 Simulate Traffic'}
        </button>
        <div className={`status-badge ${connected ? 'online' : 'offline'}`}>
          <span className="status-dot"></span>
          {connected ? 'Live' : 'Offline'}
        </div>
      </div>
    </header>
  );
}
