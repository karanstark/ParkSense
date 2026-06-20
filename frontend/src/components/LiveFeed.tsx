import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Wifi, WifiOff } from 'lucide-react';
import { createWebSocketConnection, createMockWebSocketConnection } from '../services/websocket';
import { Violation } from '../types';
import CisBadge from './CisBadge';

export default function LiveFeed() {
  const [violations, setViolations] = useState<Violation[]>([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const useMock = import.meta.env.DEV || import.meta.env.VITE_USE_MOCK === 'true';
    const connect = useMock ? createMockWebSocketConnection : createWebSocketConnection;

    const cleanup = connect({
      onConnect: () => setConnected(true),
      onDisconnect: () => setConnected(false),
      onViolation: (v) => {
        setViolations((prev) => [v, ...prev].slice(0, 30));
      },
    });
    return cleanup;
  }, []);

  return (
    <div className="card flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-white font-semibold text-base">Live Violation Feed</h2>
        <div className="flex items-center gap-1.5 text-xs">
          {connected ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400">Live</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-slate-500">Connecting...</span>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 min-h-0 max-h-[360px]">
        <AnimatePresence initial={false}>
          {violations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500">
              <AlertTriangle className="w-8 h-8 mb-2 opacity-30" />
              <p className="text-sm">Waiting for violations...</p>
            </div>
          ) : (
            violations.map((v) => (
              <motion.div
                key={v.violation_id}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-start gap-3 p-3 bg-[#0f172a] rounded-lg border border-[#1e293b] hover:border-indigo-600/30 transition-colors"
              >
                <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-white text-sm font-medium truncate">{v.vehicle_number}</span>
                    <CisBadge score={v.cis_score} category={v.cis_category} />
                  </div>
                  <p className="text-slate-400 text-xs mt-0.5 truncate">{v.violation_type} · {v.area}</p>
                  <p className="text-slate-600 text-xs mt-0.5">
                    {new Date(v.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
