import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { dashboardAPI } from '../../services/api';
import 'leaflet/dist/leaflet.css';

export default function GeoMap() {
  const [geoData, setGeoData] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchGeo = async () => {
    try {
      const res = await dashboardAPI.getGeoData();
      setGeoData(res.data.geo_data || []);
    } catch (err) {
      console.error('Failed to fetch geo data:', err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchGeo();
    const interval = setInterval(fetchGeo, 15000); // Refresh every 15s
    return () => clearInterval(interval);
  }, []);

  const getMarkerColor = (score) => {
    if (score >= 0.7) return '#ef4444';
    if (score >= 0.4) return '#f59e0b';
    return '#22c55e';
  };

  const getMarkerRadius = (score) => {
    return 5 + score * 10;
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h3>🌍 Attack Source Map</h3>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {geoData.length} attack sources
        </span>
      </div>
      <div className="panel-body" style={{ padding: 0 }}>
        {loading ? (
          <div className="loading-overlay" style={{ height: 400 }}>
            <div className="spinner"></div>
          </div>
        ) : (
          <div className="map-container">
            <MapContainer
              center={[20, 0]}
              zoom={2}
              scrollWheelZoom={true}
              style={{ height: '100%', width: '100%', background: '#0a0e1a' }}
            >
              <TileLayer
                attribution='&copy; <a href="https://carto.com/">CARTO</a>'
                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              />
              {geoData.map((point) => (
                <CircleMarker
                  key={point.id}
                  center={[point.lat, point.lng]}
                  radius={getMarkerRadius(point.weighted_score)}
                  fillColor={getMarkerColor(point.weighted_score)}
                  color={getMarkerColor(point.weighted_score)}
                  weight={1}
                  opacity={0.8}
                  fillOpacity={0.5}
                >
                  <Popup>
                    <div style={{
                      fontFamily: 'Inter, sans-serif',
                      fontSize: '0.82rem',
                      lineHeight: 1.6,
                    }}>
                      <strong>🚨 {point.attack_type?.toUpperCase()}</strong><br />
                      <strong>IP:</strong> {point.src_ip}<br />
                      <strong>Location:</strong> {point.city}, {point.country}<br />
                      <strong>Score:</strong> {(point.weighted_score * 100).toFixed(1)}%<br />
                      <strong>Time:</strong> {new Date(point.timestamp).toLocaleString()}
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>
        )}
      </div>
    </div>
  );
}
