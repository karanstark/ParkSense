import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Legend
} from 'recharts';
import { Brain, TrendingUp, Target } from 'lucide-react';
import { predictApi } from '../services/api';

const AREAS = ['Sitabuldi', 'Dharampeth', 'Itwari', 'Sadar Bazar', 'Ramdaspeth'];

export default function PredictionsPage() {
  const [selectedArea, setSelectedArea] = useState(AREAS[0]);
  const today = new Date().toISOString().split('T')[0];

  const { data: series = [], isLoading } = useQuery({
    queryKey: ['predictions', selectedArea],
    queryFn: () => predictApi.getPredictions(selectedArea),
  });

  const { data: hourly = [] } = useQuery({
    queryKey: ['predictions', 'hourly', selectedArea, today],
    queryFn: () => predictApi.getHourlyPredictions(selectedArea, today),
  });

  const { data: metrics } = useQuery({
    queryKey: ['predict', 'metrics'],
    queryFn: predictApi.getModelMetrics,
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Violation Predictions</h1>
          <p className="text-slate-400 text-sm mt-0.5">Prophet + LSTM ensemble forecasts</p>
        </div>
        <select
          value={selectedArea}
          onChange={(e) => setSelectedArea(e.target.value)}
          className="bg-[#16213e] border border-[#1e293b] text-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
        >
          {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      {/* Model metrics */}
      {metrics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Model Accuracy', value: `${(metrics.accuracy * 100).toFixed(0)}%`, icon: Target, color: 'text-emerald-400' },
            { label: 'MAE', value: metrics.mae.toFixed(1), icon: TrendingUp, color: 'text-indigo-400' },
            { label: 'RMSE', value: metrics.rmse.toFixed(1), icon: Brain, color: 'text-cyan-400' },
            { label: 'Avg Confidence', value: `${(metrics.avg_confidence * 100).toFixed(0)}%`, icon: Target, color: 'text-amber-400' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card">
              <div className={`text-xs font-medium mb-1 ${color}`}>{label}</div>
              <div className="text-2xl font-bold text-white">{value}</div>
            </div>
          ))}
        </div>
      )}

      {/* 7-day forecast */}
      <div className="card">
        <h2 className="text-white font-semibold text-base mb-4">7-Day Forecast — {selectedArea}</h2>
        {isLoading ? (
          <div className="h-48 bg-[#0f172a] rounded-lg animate-pulse" />
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={series}>
              <defs>
                <linearGradient id="predGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }}
                tickFormatter={(d) => d.slice(5)} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                labelStyle={{ color: '#f1f5f9' }}
              />
              <Legend />
              <Area
                type="monotone" dataKey="upper_bound" stroke="transparent"
                fill="#6366f1" fillOpacity={0.1} name="Confidence Band"
              />
              <Area
                type="monotone" dataKey="predicted" stroke="#6366f1"
                fill="url(#predGrad)" strokeWidth={2} name="Predicted"
              />
              <Area
                type="monotone" dataKey="lower_bound" stroke="transparent"
                fill="#0f172a" fillOpacity={1} name=" "
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Hourly pattern today */}
      <div className="card">
        <h2 className="text-white font-semibold text-base mb-4">Hourly Pattern Today — {selectedArea}</h2>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={hourly}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis
              dataKey="hour"
              tick={{ fill: '#64748b', fontSize: 11 }}
              tickFormatter={(h) => `${h}:00`}
            />
            <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
            <Tooltip
              contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
              labelFormatter={(h) => `${h}:00`}
            />
            <Bar
              dataKey="predicted_violations"
              fill="#818cf8"
              radius={[3, 3, 0, 0]}
              name="Predicted Violations"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
