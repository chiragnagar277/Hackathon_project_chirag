'use client';
import { motion } from 'framer-motion';
import { Play, Pause, RotateCcw, XCircle, CheckCircle2, Loader2 } from 'lucide-react';

export function ExecutionStatus({ status, progress, currentTask, currentAgent, onStart, onPause, onCancel }: any) {
  const config: any = {
    DRAFT: { color: 'text-gray-400', bg: 'bg-gray-800', icon: Play },
    PLANNING: { color: 'text-amber-400', bg: 'bg-amber-900/30', icon: Loader2 },
    RUNNING: { color: 'text-emerald-400', bg: 'bg-emerald-900/30', icon: Loader2 },
    PAUSED: { color: 'text-yellow-400', bg: 'bg-yellow-900/30', icon: Pause },
    COMPLETED: { color: 'text-indigo-400', bg: 'bg-indigo-900/30', icon: CheckCircle2 },
    FAILED: { color: 'text-red-400', bg: 'bg-red-900/30', icon: XCircle },
    CANCELLED: { color: 'text-gray-400', bg: 'bg-gray-800', icon: XCircle },
  };
  const c = config[status] || config.DRAFT;
  const Icon = c.icon;

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${c.bg}`}>
            <Icon className={`w-5 h-5 ${c.color} ${status === 'RUNNING' ? 'animate-spin' : ''}`} />
          </div>
          <div><h3 className="font-semibold">Execution Status</h3><p className={`text-sm ${c.color}`}>{status}</p></div>
        </div>
        <div className="flex gap-2">
          {status === 'DRAFT' && <button onClick={onStart} className="btn-primary flex items-center gap-2"><Play className="w-4 h-4" /> Start</button>}
          {status === 'RUNNING' && <>
            <button onClick={onPause} className="btn-secondary flex items-center gap-2"><Pause className="w-4 h-4" /> Pause</button>
            <button onClick={onCancel} className="btn-secondary text-red-400 flex items-center gap-2"><XCircle className="w-4 h-4" /> Cancel</button>
          </>}
          {status === 'PAUSED' && <button onClick={onStart} className="btn-primary flex items-center gap-2"><RotateCcw className="w-4 h-4" /> Resume</button>}
        </div>
      </div>
      {currentTask && <div className="mb-3 text-sm text-gray-400">Current: <span className="text-gray-200">{currentTask}</span>{currentAgent && <span className="ml-2 text-indigo-400">({currentAgent})</span>}</div>}
      <div className="relative h-2 bg-gray-800 rounded-full overflow-hidden">
        <motion.div className="absolute h-full bg-indigo-600 rounded-full" initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 0.5 }} />
      </div>
      <div className="mt-1 text-right text-xs text-gray-500">{progress}%</div>
    </div>
  );
}