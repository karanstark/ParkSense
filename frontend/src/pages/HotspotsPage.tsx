import { useQuery } from '@tanstack/react-query';
import { MapPin, TrendingUp, Clock, AlertTriangle } from 'lucide-react';
import { hotspotsApi } from '../services/api';
import ViolationMap from '../components/ViolationMap';

const SEVERITY_COLOR: Record<string, string> = {
  CRITICAL: 'badge-critical',
  HIGH: 'badge-high',
  MEDIUM: 'badge-medium',
  LOW: 'badge-low',
};

function getSeverity(avgCis: number) {
  if (avgCis >= 0.75) return 'CRITICAL';
  if (avgCis >= 0.5) return 'HIGH';
  if (avgCis >= 0.25) return 'MEDIUM';
  return 'LOW';
}

export default function HotspotsPage() {
  const { data: hotspots = [], isLoading } = useQuery({
    queryKey: ['hotspots'],
    queryFn: hotspotsApi.getHotspots,
  });
  const { data: heatmap = [] } = useQuery({
    queryKey: ['heatmap'],
    queryFn: () => hotspotsApi.getHeatmap(),
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-white">Violation Hotspots</h1>
        <p className="text-slate-400 text-sm mt-0.5">{hotspots.length} active hotspots detected</p>
      </div>

      {/* Map */}
      <div className="card">
        <h2 className="text-white font-semibold text-base mb-3">Geospatial View</h2>
        <ViolationMap hotspots={hotspots} heatmapPoints={heatmap} height="440px" />
      </div>

      {/* Hotspot cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="card animate-pulse space-y-3">
              <div className="h-4 bg-[#1e293b] rounded w-3/4" />
              <div className="h-3 bg-[#1e293b] rounded w-1/2" />
              <div className="h-3 bg-[#1e293b] rounded w-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {hotspots.map((h) => {
            const severity = getSeverity(Number(h.avg_cis_score));
            return (
              <div key={h.id} className="card hover:border-indigo-600/30 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="text-white font-semibold">{h.area}</h3>
                    <p className="text-slate-400 text-xs mt-0.5">{h.ward}</p>
                  </div>
                  <span className={SEVERITY_COLOR[severity]}>{severity}</span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <AlertTriangle className="w-3.5 h-3.5 text-orange-400 flex-shrink-0" />
                    <span>{h.violation_count} violations</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <TrendingUp className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
                    <span>CIS {Number(h.avg_cis_score).toFixed(3)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <Clock className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                    <span>Peak {h.peak_hour}:00</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                    <span>R {h.radius_meters}m</span>
                  </div>
                </div>

                {h.peak_day && (
                  <div className="mt-3 pt-3 border-t border-[#1e293b]">
                    <p className="text-slate-500 text-xs">Busiest: <span className="text-slate-300">{h.peak_day}</span></p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
