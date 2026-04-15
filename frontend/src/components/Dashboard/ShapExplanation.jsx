import { useSocket } from '../../context/SocketContext';
import { useState } from 'react';

export default function ShapExplanation() {
  const { predictions } = useSocket();
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Get the most recent attack predictions for SHAP display
  const attackPredictions = predictions.filter(p => p.final_label === 'attack').slice(0, 20);
  const selected = attackPredictions[selectedIndex] || predictions[0];

  if (!selected) {
    return (
      <div className="panel">
        <div className="panel-header">
          <h3>🔬 SHAP Explainability</h3>
        </div>
        <div className="panel-body">
          <div className="empty-state">
            <div className="empty-icon">🔬</div>
            <p>No predictions to explain yet. Run some traffic simulations first.</p>
          </div>
        </div>
      </div>
    );
  }

  // Parse shap_values — could be a JSON string from DB or an array from socket
  let shapValues = [];
  try {
    const raw = selected.shap_values;
    if (Array.isArray(raw)) shapValues = raw;
    else if (typeof raw === 'string' && raw.length > 2) shapValues = JSON.parse(raw);
  } catch { /* ignore parse errors */ }
  const maxAbs = Math.max(...shapValues.map(s => Math.abs(s.value || 0)), 0.001);

  return (
    <div className="panel">
      <div className="panel-header">
        <h3>🔬 SHAP Feature Importance</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className={`attack-badge ${selected.final_label}`}>
            {selected.attack_type || selected.final_label}
          </span>
          <span style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
          }}>
            Score: {((selected.weighted_score || 0) * 100).toFixed(1)}%
          </span>
        </div>
      </div>

      <div className="panel-body">
        {attackPredictions.length > 1 && (
          <div style={{ marginBottom: 16, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {attackPredictions.slice(0, 10).map((p, i) => (
              <button
                key={i}
                className={`btn btn-sm ${i === selectedIndex ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSelectedIndex(i)}
                style={{ fontSize: '0.7rem', padding: '4px 10px' }}
              >
                {p.src_ip?.split('.').slice(-1)[0] || `#${i + 1}`}
              </button>
            ))}
          </div>
        )}

        {/* Prediction Summary */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 12,
          marginBottom: 20,
          padding: 12,
          background: 'var(--bg-tertiary)',
          borderRadius: 'var(--radius-md)',
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              RF Confidence
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-cyan)' }}>
              {((selected.rf_confidence || 0) * 100).toFixed(1)}%
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              IF Anomaly
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-orange)' }}>
              {((selected.if_anomaly_score || 0) * 100).toFixed(1)}%
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Weighted Score
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-red)' }}>
              {((selected.weighted_score || 0) * 100).toFixed(1)}%
            </div>
          </div>
        </div>

        {/* SHAP Bars */}
        <div style={{ marginBottom: 12 }}>
          <div style={{
            fontSize: '0.72rem',
            color: 'var(--text-muted)',
            marginBottom: 12,
            display: 'flex',
            gap: 16,
          }}>
            <span style={{ color: 'var(--accent-red)' }}>■ Pushes toward ATTACK</span>
            <span style={{ color: 'var(--accent-blue)' }}>■ Pushes toward NORMAL</span>
          </div>

          {shapValues.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
              SHAP values unavailable for this prediction.
            </p>
          ) : (
            shapValues.map((s, i) => (
              <div className="shap-bar" key={i}>
                <span className="feature-name">{s.feature}</span>
                <div className="bar-container">
                  <div
                    className={`bar-fill ${s.value >= 0 ? 'positive' : 'negative'}`}
                    style={{ width: `${(Math.abs(s.value) / maxAbs) * 100}%` }}
                  />
                </div>
                <span className="bar-value" style={{
                  color: s.value >= 0 ? 'var(--accent-red)' : 'var(--accent-blue)',
                }}>
                  {s.value >= 0 ? '+' : ''}{s.value.toFixed(4)}
                </span>
              </div>
            ))
          )}
        </div>

        <p style={{
          fontSize: '0.72rem',
          color: 'var(--text-muted)',
          marginTop: 16,
          borderTop: '1px solid var(--border-color)',
          paddingTop: 12,
        }}>
          SHAP (SHapley Additive exPlanations) uses game theory to explain individual predictions.
          Each bar shows how much a feature contributes to pushing the prediction toward attack (red) or normal (blue).
        </p>
      </div>
    </div>
  );
}
