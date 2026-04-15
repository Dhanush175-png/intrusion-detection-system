import MetricsPanel from '../components/Dashboard/MetricsPanel';
import LiveTrafficFeed from '../components/Dashboard/LiveTrafficFeed';
import ShapExplanation from '../components/Dashboard/ShapExplanation';
import TrafficCharts from '../components/Dashboard/TrafficCharts';

export default function DashboardPage() {
  return (
    <div>
      <MetricsPanel />
      <TrafficCharts />
      <div className="dashboard-grid">
        <LiveTrafficFeed />
        <ShapExplanation />
      </div>
    </div>
  );
}
