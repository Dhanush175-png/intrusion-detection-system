import { useSocket } from '../context/SocketContext';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';

export default function MetricsPage() {
  const { metrics, threshold, modelsLoaded } = useSocket();

  const metricsData = [
    { name: 'Accuracy', value: (metrics.accuracy || 0) * 100 },
    { name: 'Precision', value: (metrics.precision || 0) * 100 },
    { name: 'Recall', value: (metrics.recall || 0) * 100 },
    { name: 'F1-Score', value: (metrics.f1_score || 0) * 100 },
  ];

  const radarData = metricsData.map(m => ({
    metric: m.name,
    value: m.value,
    fullMark: 100,
  }));

  const customTooltipStyle = {
    background: '#1a2234',
    border: '1px solid rgba(148,163,184,0.2)',
    borderRadius: 8,
    padding: '8px 12px',
    fontSize: '0.78rem',
    color: '#f0f4ff',
  };

  return (
    <div>
      {/* Model Status */}
      <div className="panel" style={{ marginBottom: 'var(--space-md)' }}>
        <div className="panel-header">
          <h3>⚙️ Model Status</h3>
          <span className={`status-badge ${modelsLoaded ? 'online' : 'offline'}`}>
            <span className="status-dot"></span>
            {modelsLoaded ? 'Models Loaded' : 'Using Demo Mode'}
          </span>
        </div>
        <div className="panel-body">
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 16
          }}>
            <div className="glass-card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>
                Random Forest
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--accent-cyan)' }}>
                🌲 Supervised
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                100 estimators · max_depth=20
              </div>
            </div>
            <div className="glass-card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>
                Isolation Forest
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--accent-orange)' }}>
                🔍 Unsupervised
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                contamination=0.1 · anomaly detection
              </div>
            </div>
            <div className="glass-card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>
                Dynamic Threshold
              </div>
              <div style={{
                fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-mono)',
                color: 'var(--accent-purple)'
              }}>
                {(threshold.current_threshold || 0.5).toFixed(4)}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                μ={threshold.mean_score?.toFixed(3) || '0'} · σ={threshold.std_score?.toFixed(3) || '0'}
              </div>
            </div>
            <div className="glass-card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>
                Alpha Weight
              </div>
              <div style={{
                fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-mono)',
                color: 'var(--accent-blue)'
              }}>
                α = 0.6
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                60% RF + 40% IF weighting
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="dashboard-grid">
        <div className="panel">
          <div className="panel-header">
            <h3>📊 Performance Metrics</h3>
          </div>
          <div className="panel-body">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={metricsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip contentStyle={customTooltipStyle} formatter={(val) => `${val.toFixed(1)}%`} />
                <Bar dataKey="value" fill="#06d6a0" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3>🕸️ Radar Overview</h3>
          </div>
          <div className="panel-body">
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(148,163,184,0.2)" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b' }} />
                <Radar name="Score" dataKey="value" stroke="#06d6a0" fill="#06d6a0" fillOpacity={0.2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Hybrid Model Explanation */}
      <div className="panel" style={{ marginTop: 'var(--space-md)' }}>
        <div className="panel-header">
          <h3>🧠 Hybrid Scoring Formula</h3>
        </div>
        <div className="panel-body" style={{ fontFamily: 'var(--font-mono)', textAlign: 'center' }}>
          <div style={{
            background: 'var(--bg-tertiary)', padding: 20, borderRadius: 'var(--radius-md)',
            display: 'inline-block', margin: '0 auto 16px',
          }}>
            <div style={{ fontSize: '1.1rem', marginBottom: 8 }}>
              <span style={{ color: 'var(--accent-cyan)' }}>weighted_score</span>
              {' = '}
              <span style={{ color: 'var(--accent-blue)' }}>α</span>
              {' × '}
              <span style={{ color: 'var(--accent-green)' }}>RF_prob</span>
              {' + '}
              <span style={{ color: 'var(--accent-orange)' }}>(1-α)</span>
              {' × '}
              <span style={{ color: 'var(--accent-orange)' }}>IF_score</span>
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              <span style={{ color: 'var(--accent-purple)' }}>is_attack</span>
              {' = weighted_score > '}
              <span style={{ color: 'var(--accent-red)' }}>dynamic_threshold</span>
            </div>
          </div>
          <p style={{
            fontSize: '0.8rem', color: 'var(--text-secondary)', maxWidth: 600,
            margin: '0 auto', fontFamily: 'var(--font-primary)',
          }}>
            The dynamic threshold adapts based on recent traffic patterns:
            threshold = μ(recent_scores) + 2σ(recent_scores), clamped between 0.3 and 0.9.
          </p>
        </div>
      </div>
    </div>
  );
}
