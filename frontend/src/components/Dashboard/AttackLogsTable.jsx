import { useState, useEffect } from 'react';
import { logsAPI } from '../../services/api';

export default function AttackLogsTable() {
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(0);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState(null);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = { page, per_page: 15 };
      if (filter) params.label = filter;
      const res = await logsAPI.getLogs(params);
      setLogs(res.data.logs);
      setTotal(res.data.total);
      setPages(res.data.pages);
    } catch (err) {
      console.error('Failed to fetch logs:', err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchLogs();
  }, [page, filter]);

  const formatTime = (ts) => {
    const d = new Date(ts);
    return d.toLocaleString('en-US', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hour12: false,
    });
  };

  return (
    <div className="panel full-width">
      <div className="panel-header">
        <h3>📋 Attack Logs</h3>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select
            value={filter}
            onChange={(e) => { setFilter(e.target.value); setPage(1); }}
            className="form-input"
            style={{ width: 140, padding: '6px 10px', fontSize: '0.78rem' }}
          >
            <option value="">All Traffic</option>
            <option value="attack">Attacks Only</option>
            <option value="normal">Normal Only</option>
          </select>
          <button className="btn btn-secondary btn-sm" onClick={fetchLogs}>
            🔄 Refresh
          </button>
        </div>
      </div>

      <div className="panel-body" style={{ padding: 0 }}>
        {loading ? (
          <div className="loading-overlay">
            <div className="spinner"></div>
          </div>
        ) : logs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <p>No log entries found.</p>
          </div>
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Source IP</th>
                    <th>Protocol</th>
                    <th>Service</th>
                    <th>RF Prediction</th>
                    <th>IF Score</th>
                    <th>Weighted</th>
                    <th>Label</th>
                    <th>Country</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedLog(selectedLog?.id === log.id ? null : log)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                        {formatTime(log.timestamp)}
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
                        {log.src_ip}
                      </td>
                      <td>
                        <span className="attack-badge normal">{log.protocol}</span>
                      </td>
                      <td style={{ fontSize: '0.8rem' }}>{log.service}</td>
                      <td>
                        <span className={`attack-badge ${log.rf_prediction}`}>
                          {log.rf_prediction}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
                        {((log.if_anomaly_score || 0) * 100).toFixed(1)}%
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div className="score-bar" style={{ width: 60 }}>
                            <div
                              className={`score-fill ${
                                (log.weighted_score || 0) >= 0.7 ? 'high' :
                                (log.weighted_score || 0) >= 0.4 ? 'medium' : 'low'
                              }`}
                              style={{ width: `${(log.weighted_score || 0) * 100}%` }}
                            />
                          </div>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
                            {((log.weighted_score || 0) * 100).toFixed(0)}%
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className={`attack-badge ${log.final_label}`}>
                          {log.final_label}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.78rem' }}>{log.country || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* SHAP Panel for selected log */}
            {selectedLog && selectedLog.shap_values && (() => {
              let parsedShap = [];
              try {
                parsedShap = typeof selectedLog.shap_values === 'string'
                  ? JSON.parse(selectedLog.shap_values)
                  : selectedLog.shap_values;
              } catch { /* ignore */ }
              if (!Array.isArray(parsedShap) || parsedShap.length === 0) return null;
              return (
                <div style={{
                  padding: 'var(--space-lg)',
                  borderTop: '1px solid var(--border-color)',
                  background: 'rgba(6, 214, 160, 0.03)',
                }}>
                  <h4 style={{ fontSize: '0.85rem', marginBottom: 12, color: 'var(--accent-cyan)' }}>
                    🔬 SHAP Explanation — Log #{selectedLog.id}
                  </h4>
                  <ShapInline shapValues={parsedShap} />
                </div>
              );
            })()}

            <div className="pagination">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
              <span className="page-info">Page {page} of {pages} ({total} total)</span>
              <button disabled={page >= pages} onClick={() => setPage(p => p + 1)}>Next →</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ShapInline({ shapValues }) {
  if (!shapValues || shapValues.length === 0) {
    return <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>No SHAP data available.</p>;
  }

  const maxAbs = Math.max(...shapValues.map(s => Math.abs(s.value)), 0.001);

  return (
    <div>
      {shapValues.slice(0, 8).map((s, i) => (
        <div className="shap-bar" key={i}>
          <span className="feature-name">{s.feature}</span>
          <div className="bar-container">
            <div
              className={`bar-fill ${s.value >= 0 ? 'positive' : 'negative'}`}
              style={{ width: `${(Math.abs(s.value) / maxAbs) * 100}%` }}
            />
          </div>
          <span className="bar-value" style={{
            color: s.value >= 0 ? 'var(--accent-red)' : 'var(--accent-blue)'
          }}>
            {s.value >= 0 ? '+' : ''}{s.value.toFixed(4)}
          </span>
        </div>
      ))}
    </div>
  );
}
