import { useQuery } from '@tanstack/react-query';
import { Shield, Users, Clock, MapPin, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { enforcementApi } from '../services/api';

const PRIORITY_COLOR: Record<number, string> = {
  5: 'bg-red-500/20 text-red-400 border-red-500/30',
  4: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  3: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  2: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  1: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
};

const PRIORITY_LABEL: Record<number, string> = {
  5: 'URGENT', 4: 'HIGH', 3: 'MEDIUM', 2: 'LOW', 1: 'MINIMAL'
};

export default function EnforcementPage() {
  const { data: priorities = [], isLoading } = useQuery({
    queryKey: ['enforcement', 'priorities'],
    queryFn: enforcementApi.getPriorities,
    refetchInterval: 60_000,
  });

  const handleDeploy = async (id: number, officers: number) => {
    try {
      await enforcementApi.deployOfficers(id, officers);
      toast.success(`${officers} officers deployed!`);
    } catch {
      toast.error('Deployment failed');
    }
  };

  const handleDownloadReport = async () => {
    try {
      const blob = await enforcementApi.downloadPdfReport();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `enforcement_report_${format(new Date(), 'yyyy-MM-dd')}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Report download failed');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Enforcement Priorities</h1>
          <p className="text-slate-400 text-sm mt-0.5">ML-generated deployment recommendations</p>
        </div>
        <button onClick={handleDownloadReport} className="btn-secondary text-sm flex items-center gap-2">
          <Shield className="w-4 h-4" /> Download Report
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card animate-pulse h-28" />
          ))}
        </div>
      ) : priorities.length === 0 ? (
        <div className="card flex flex-col items-center py-16 text-slate-500">
          <AlertCircle className="w-10 h-10 mb-3 opacity-30" />
          <p>No enforcement priorities generated yet.</p>
          <p className="text-xs mt-1">Seed data and run the ML model to generate recommendations.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {priorities.map((p) => (
            <div key={p.id} className={`card border ${PRIORITY_COLOR[p.priority_level] ?? 'border-[#1e293b]'} hover:shadow-lg transition-all`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap mb-2">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded border ${PRIORITY_COLOR[p.priority_level]}`}>
                      P{p.priority_level} · {PRIORITY_LABEL[p.priority_level]}
                    </span>
                    {p.area && (
                      <span className="flex items-center gap-1 text-slate-300 text-sm">
                        <MapPin className="w-3.5 h-3.5" /> {p.area}
                        {p.ward && <span className="text-slate-500">· {p.ward}</span>}
                      </span>
                    )}
                  </div>

                  <p className="text-slate-400 text-sm mb-3">{p.reason || 'High violation density detected in this area.'}</p>

                  <div className="flex items-center gap-4 flex-wrap text-sm text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-indigo-400" />
                      {p.recommended_officers} officers recommended
                    </span>
                    {p.recommended_time && (
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-cyan-400" />
                        {format(new Date(p.recommended_time), 'HH:mm, dd MMM')}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => handleDeploy(p.id, p.recommended_officers)}
                  className="flex-shrink-0 btn-primary text-sm"
                >
                  Deploy
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
