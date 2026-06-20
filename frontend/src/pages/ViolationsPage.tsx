import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Filter, Download, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { violationsApi } from '../services/api';
import { ViolationFilters } from '../types';
import CisBadge from '../components/CisBadge';

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-500/20 text-yellow-400',
  confirmed: 'bg-blue-500/20 text-blue-400',
  resolved: 'bg-emerald-500/20 text-emerald-400',
  disputed: 'bg-red-500/20 text-red-400',
  issued: 'bg-purple-500/20 text-purple-400',
};

export default function ViolationsPage() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<ViolationFilters>({});
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['violations', page, filters, search],
    queryFn: () => violationsApi.getViolations({ ...filters, search: search || undefined }, page, 20),
  });

  const handleExport = async () => {
    try {
      const blob = await violationsApi.exportCsv(filters);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `violations_${format(new Date(), 'yyyy-MM-dd')}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('CSV exported');
    } catch {
      toast.error('Export failed');
    }
  };

  const setFilter = (key: keyof ViolationFilters, val: string) => {
    setFilters((prev) => ({ ...prev, [key]: val || undefined }));
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Violations</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            {data?.total?.toLocaleString() ?? '—'} total records
          </p>
        </div>
        <button onClick={handleExport} className="btn-secondary flex items-center gap-2 text-sm">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="card flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search vehicle no..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full bg-[#0f172a] border border-[#1e293b] text-white rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
          />
        </div>
        <select
          onChange={(e) => setFilter('area', e.target.value)}
          className="bg-[#0f172a] border border-[#1e293b] text-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
        >
          <option value="">All Areas</option>
          {['Sitabuldi', 'Dharampeth', 'Itwari', 'Sadar Bazar', 'Ramdaspeth'].map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <select
          onChange={(e) => setFilter('status', e.target.value)}
          className="bg-[#0f172a] border border-[#1e293b] text-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
        >
          <option value="">All Status</option>
          {['pending', 'confirmed', 'resolved', 'disputed'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          onChange={(e) => setFilter('vehicle_type', e.target.value)}
          className="bg-[#0f172a] border border-[#1e293b] text-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
        >
          <option value="">All Vehicles</option>
          {['car', 'bike', 'truck', 'auto', 'bus'].map((v) => (
            <option key={v} value={v}>{v}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#1e293b]">
                {['Violation ID', 'Timestamp', 'Vehicle', 'Type', 'Area', 'Duration', 'Fine', 'CIS', 'Status'].map((h) => (
                  <th key={h} className="text-left text-slate-400 font-medium px-4 py-3 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-[#1e293b]/50">
                    {Array.from({ length: 9 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-[#1e293b] rounded animate-pulse w-20" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : data?.data.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-16 text-slate-500">
                    <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p>No violations found</p>
                  </td>
                </tr>
              ) : (
                data?.data.map((v) => (
                  <tr key={v.id} className="border-b border-[#1e293b]/50 hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-3 font-mono text-indigo-400 text-xs">{v.violation_id}</td>
                    <td className="px-4 py-3 text-slate-300 whitespace-nowrap">
                      {format(new Date(v.timestamp), 'dd MMM yy HH:mm')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-white font-medium">{v.vehicle_number}</div>
                      <div className="text-slate-500 text-xs capitalize">{v.vehicle_type}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-300">{v.violation_type}</td>
                    <td className="px-4 py-3 text-slate-300">{v.area}</td>
                    <td className="px-4 py-3 text-slate-400">{v.duration_minutes}m</td>
                    <td className="px-4 py-3 text-white">₹{Number(v.fine_amount).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <CisBadge score={Number(v.cis_score)} />
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${STATUS_COLORS[v.status] ?? ''}`}>
                        {v.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data && data.total_pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-[#1e293b]">
            <p className="text-slate-400 text-sm">
              Page {page} of {data.total_pages}
            </p>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1e293b] disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={page >= data.total_pages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1e293b] disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
