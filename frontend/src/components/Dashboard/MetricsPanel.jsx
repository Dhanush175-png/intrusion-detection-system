import { useSocket } from '../../context/SocketContext';
import { useEffect, useState } from 'react';
import { dashboardAPI } from '../../services/api';

export default function MetricsPanel() {
  const { metrics: socketMetrics, predictions, threshold } = useSocket();
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    dashboardAPI.getSummary().then(res => setSummary(res.data)).catch(() => {});
  }, [predictions.length]);

  const totalPredictions = summary?.total_predictions || predictions.length;
  const totalAttacks = summary?.total_attacks ||
    predictions.filter(p => p.final_label === 'attack').length;
  const attackRate = totalPredictions > 0
    ? ((totalAttacks / totalPredictions) * 100).toFixed(1)
    : '0.0';

  const metricsData = [
    {
      label: 'Total Analyzed',
      value: totalPredictions.toLocaleString(),
      icon: '📊',
      color: 'cyan',
    },
    {
      label: 'Threats Detected',
      value: totalAttacks.toLocaleString(),
      icon: '🚨',
      color: 'red',
    },
    {
      label: 'Attack Rate',
      value: `${attackRate}%`,
      icon: '📈',
      color: 'orange',
    },
    {
      label: 'Accuracy',
      value: `${((socketMetrics.accuracy || 0) * 100).toFixed(1)}%`,
      icon: '🎯',
      color: 'green',
    },
    {
      label: 'Precision',
      value: `${((socketMetrics.precision || 0) * 100).toFixed(1)}%`,
      icon: '🔍',
      color: 'blue',
    },
    {
      label: 'F1-Score',
      value: `${((socketMetrics.f1_score || 0) * 100).toFixed(1)}%`,
      icon: '⚡',
      color: 'purple',
    },
  ];

  return (
    <div className="metrics-grid">
      {metricsData.map((m) => (
        <div className={`metric-card ${m.color}`} key={m.label}>
          <div className="metric-header">
            <span className="metric-label">{m.label}</span>
            <span className="metric-icon">{m.icon}</span>
          </div>
          <div className="metric-value">{m.value}</div>
          <div className="metric-change">
            Threshold: {(threshold.current_threshold || 0.5).toFixed(3)}
          </div>
        </div>
      ))}
    </div>
  );
}
