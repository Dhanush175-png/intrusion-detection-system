import { useSocket } from '../../context/SocketContext';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, CartesianGrid
} from 'recharts';

const COLORS = ['#22c55e', '#ef4444', '#f59e0b', '#8b5cf6', '#ec4899', '#3b82f6'];

export default function TrafficCharts() {
  const { predictions } = useSocket();

  // Attack type distribution
  const typeCounts = {};
  predictions.forEach(p => {
    const type = p.attack_type || p.final_label || 'unknown';
    typeCounts[type] = (typeCounts[type] || 0) + 1;
  });
  const pieData = Object.entries(typeCounts).map(([name, value]) => ({ name, value }));

  // Score timeline (last 30 predictions reversed for chronological order)
  const timelineData = predictions.slice(0, 30).reverse().map((p, i) => ({
    index: i,
    weighted: +((p.weighted_score || 0) * 100).toFixed(1),
    rf: +((p.rf_confidence || 0) * 100).toFixed(1),
    if_score: +((p.if_anomaly_score || 0) * 100).toFixed(1),
  }));

  // Protocol distribution
  const protoCounts = {};
  predictions.forEach(p => {
    const proto = p.protocol || 'unknown';
    protoCounts[proto] = (protoCounts[proto] || 0) + 1;
  });
  const barData = Object.entries(protoCounts).map(([name, count]) => ({ name, count }));

  const customTooltipStyle = {
    background: '#1a2234',
    border: '1px solid rgba(148,163,184,0.2)',
    borderRadius: 8,
    padding: '8px 12px',
    fontSize: '0.78rem',
    color: '#f0f4ff',
  };

  return (
    <div className="dashboard-grid">
      {/* Score Timeline */}
      <div className="panel full-width">
        <div className="panel-header">
          <h3>📈 Score Timeline</h3>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            Last {timelineData.length} predictions
          </span>
        </div>
        <div className="panel-body">
          {timelineData.length === 0 ? (
            <div className="empty-state"><p>No data yet</p></div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={timelineData}>
                <defs>
                  <linearGradient id="colorWeighted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorRF" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06d6a0" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#06d6a0" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="index" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip contentStyle={customTooltipStyle} />
                <Area type="monotone" dataKey="weighted" stroke="#ef4444" fill="url(#colorWeighted)" name="Weighted Score" />
                <Area type="monotone" dataKey="rf" stroke="#06d6a0" fill="url(#colorRF)" name="RF Confidence" />
                <Area type="monotone" dataKey="if_score" stroke="#f59e0b" fill="transparent" strokeDasharray="5 5" name="IF Score" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Attack Type Pie */}
      <div className="panel">
        <div className="panel-header">
          <h3>🎯 Attack Distribution</h3>
        </div>
        <div className="panel-body" style={{ display: 'flex', justifyContent: 'center' }}>
          {pieData.length === 0 ? (
            <div className="empty-state"><p>No data</p></div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  innerRadius={50}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={customTooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Protocol Bar Chart */}
      <div className="panel">
        <div className="panel-header">
          <h3>📊 Protocol Breakdown</h3>
        </div>
        <div className="panel-body">
          {barData.length === 0 ? (
            <div className="empty-state"><p>No data</p></div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={customTooltipStyle} />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
