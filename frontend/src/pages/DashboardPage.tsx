import { useQuery } from '@tanstack/react-query';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  AreaChart, Area, CartesianGrid
} from 'recharts';
import {
  AlertTriangle, MapPin, Activity, TrendingUp,
  Users, DollarSign
} from 'lucide-react';
import StatCard from '../components/StatCard';
import LiveFeed from '../components/LiveFeed';
import ViolationMap from '../components/ViolationMap';
import { violationsApi, hotspotsApi, trendsApi } from '../services/api';

export default function DashboardPage() {
  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: violationsApi.getStats,
    refetchInterval: 30_000,
  });
  const { data: hotspots = [] } = useQuery({
    queryKey: ['hotspots'],
    queryFn: hotspotsApi.getHotspots,
  });
  const { data: heatmap = [] } = useQuery({
    queryKey: ['heatmap'],
    queryFn: () => hotspotsApi.getHeatmap(),
  });
  const { data: trends = [] } = useQuery({
    queryKey: ['trends', 'daily', 14],
    queryFn: () => trendsApi.getTrends({ granularity: 'daily', days: 14 }),
  });
  const { data: peakHours = [] } = useQuery({
    queryKey: ['peakHours'],
    queryFn: () => trendsApi.getPeakHours(),
  });
  const { data: vehicleBreakdown = [] } = useQuery({
    queryKey: ['vehicleBreakdown'],
    queryFn: trendsApi.getVehicleBreakdown,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 text-sm mt-0.5">Nagpur Parking Enforcement Intelligence</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Total Violations"
          value={stats?.total_violations?.toLocaleString() ?? '—'}
          icon={AlertTriangle}
          color="red"
          change={stats?.violations_change_pct}
        />
        <StatCard
          title="Today"
          value={stats?.violations_today ?? '—'}
          icon={Activity}
          color="indigo"
        />
        <StatCard
          title="Active Hotspots"
          value={stats?.active_hotspots ?? '—'}
          icon={MapPin}
          color="amber"
        />
        <StatCard
          title="Avg CIS Score"
          value={stats ? stats.avg_cis.toFixed(3) : '—'}
          icon={TrendingUp}
          color="cyan"
        />
        <StatCard
          title="Officers Out"
          value={stats?.officers_deployed ?? '—'}
          icon={Users}
          color="emerald"
        />
        <StatCard
          title="Collection"
          value={stats ? `₹${(stats.collection_amount / 1000).toFixed(0)}K` : '—'}
          icon={DollarSign}
          color="emerald"
        />
      </div>

      {/* Map + Live Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 card">
          <h2 className="text-white font-semibold text-base mb-3">Violation Heatmap</h2>
          <ViolationMap heatmapPoints={heatmap} hotspots={hotspots} height="380px" />
        </div>
        <div className="xl:col-span-1">
          <LiveFeed />
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Daily trend */}
        <div className="lg:col-span-2 card">
          <h2 className="text-white font-semibold text-base mb-4">Daily Violations (14 days)</h2>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={trends}>
              <defs>
                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="timestamp" tick={{ fill: '#64748b', fontSize: 11 }}
                tickFormatter={(v) => v.slice(5)} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                labelStyle={{ color: '#f1f5f9' }}
              />
              <Area type="monotone" dataKey="count" stroke="#6366f1" fill="url(#colorCount)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Vehicle breakdown */}
        <div className="card">
          <h2 className="text-white font-semibold text-base mb-4">By Vehicle Type</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={vehicleBreakdown} layout="vertical">
              <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis dataKey="vehicle_type" type="category" tick={{ fill: '#94a3b8', fontSize: 12 }} width={45} />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
              />
              <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Peak hours */}
      <div className="card">
        <h2 className="text-white font-semibold text-base mb-4">Peak Hour Analysis</h2>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={peakHours}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="hour" tick={{ fill: '#64748b', fontSize: 11 }}
              tickFormatter={(h) => `${h}:00`} />
            <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
            <Tooltip
              contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
              labelFormatter={(h) => `${h}:00`}
            />
            <Bar dataKey="count" radius={[3, 3, 0, 0]}
              fill="#6366f1"
              label={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
