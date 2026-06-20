import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import { HeatmapPoint, Hotspot } from '../types';
import 'leaflet/dist/leaflet.css';

interface Props {
  heatmapPoints?: HeatmapPoint[];
  hotspots?: Hotspot[];
  height?: string;
}

const NAGPUR = { lat: 21.1458, lng: 79.0882 };

function getSeverityColor(avgCis: number) {
  if (avgCis >= 0.75) return '#ef4444';
  if (avgCis >= 0.5) return '#f97316';
  if (avgCis >= 0.25) return '#eab308';
  return '#22c55e';
}

export default function ViolationMap({ heatmapPoints = [], hotspots = [], height = '400px' }: Props) {
  return (
    <MapContainer
      center={[NAGPUR.lat, NAGPUR.lng]}
      zoom={13}
      style={{ height, width: '100%', borderRadius: '0.75rem' }}
      zoomControl={true}
      attributionControl={false}
    >
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; CartoDB'
      />

      {/* Heatmap as circle markers */}
      {heatmapPoints.map((pt, i) => (
        <CircleMarker
          key={`heat-${i}`}
          center={[pt.lat, pt.lng]}
          radius={6}
          pathOptions={{
            fillColor: '#6366f1',
            fillOpacity: Math.min(0.9, pt.intensity + 0.3),
            stroke: false,
          }}
        />
      ))}

      {/* Hotspot circles */}
      {hotspots.map((h) => (
        <CircleMarker
          key={`hs-${h.id}`}
          center={[h.center_lat, h.center_lng]}
          radius={18}
          pathOptions={{
            color: getSeverityColor(h.avg_cis_score),
            fillColor: getSeverityColor(h.avg_cis_score),
            fillOpacity: 0.25,
            weight: 2,
          }}
        >
          <Popup>
            <div className="text-sm">
              <p className="font-bold">{h.area}</p>
              <p>{h.ward}</p>
              <p>Violations: {h.violation_count}</p>
              <p>Avg CIS: {Number(h.avg_cis_score).toFixed(3)}</p>
              <p>Peak: {h.peak_hour}:00 {h.peak_day}</p>
            </div>
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
