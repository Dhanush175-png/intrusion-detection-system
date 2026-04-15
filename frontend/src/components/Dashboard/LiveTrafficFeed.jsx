import { useSocket } from '../../context/SocketContext';

export default function LiveTrafficFeed() {
  const { predictions } = useSocket();

  const formatTime = (ts) => {
    if (!ts) return '--:--:--';
    const d = new Date(ts);
    return d.toLocaleTimeString('en-US', { hour12: false });
  };

  const getScoreColor = (score) => {
    if (score >= 0.7) return 'var(--accent-red)';
    if (score >= 0.4) return 'var(--accent-orange)';
    return 'var(--accent-green)';
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h3>📡 Live Traffic Feed</h3>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {predictions.length} entries
        </span>
      </div>
      <div className="live-feed">
        {predictions.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📡</div>
            <p>No traffic data yet. Click "Simulate Traffic" to generate demo data.</p>
          </div>
        ) : (
          predictions.slice(0, 30).map((p, i) => (
            <div className="feed-item" key={p.id || i}>
              <span className="feed-time">{formatTime(p.timestamp)}</span>
              <span className="feed-ip">{p.src_ip || '—'}</span>
              <div className="feed-details">
                <span className={`attack-badge ${p.attack_type || p.final_label}`}>
                  {p.attack_type || p.final_label}
                </span>
                <span className={`attack-badge ${p.rf_prediction}`} style={{ opacity: 0.7 }}>
                  RF: {p.rf_prediction}
                </span>
              </div>
              <span
                className="feed-score"
                style={{ color: getScoreColor(p.weighted_score || 0) }}
              >
                {((p.weighted_score || 0) * 100).toFixed(1)}%
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
