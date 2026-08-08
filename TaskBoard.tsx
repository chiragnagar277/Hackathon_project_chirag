'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, CheckCircle2, XCircle, AlertCircle, SkipForward, RotateCcw, Play } from 'lucide-react';

const columns = [
  { id: 'PENDING', label: 'Pending', color: 'border-gray-700' },
  { id: 'RUNNING', label: 'Running', color: 'border-amber-600' },
  { id: 'COMPLETED', label: 'Completed', color: 'border-emerald-600' },
  { id: 'FAILED', label: 'Failed', color: 'border-red-600' },
];

const icons: any = { PENDING: Clock, RUNNING: Play, COMPLETED: CheckCircle2, FAILED: XCircle, SKIPPED: SkipForward, NEEDS_APPROVAL: AlertCircle };

export function TaskBoard({ tasks, onRetry, onSkip }: any) {
  const [selected, setSelected] = useState<any>(null);
  const byStatus = columns.reduce((acc: any, col) => { acc[col.id] = tasks.filter((t: any) => t.status === col.id); return acc; }, {});

  return (
    <div className="grid grid-cols-4 gap-4">
      {columns.map((col) => (
        <div key={col.id} className={`card border-t-2 ${col.color}`}>
          <h3 className="font-semibold text-sm mb-3 flex items-center justify-between">
            {col.label}<span className="text-xs text-gray-500 bg-gray-800 px-2 py-0.5 rounded-full">{byStatus[col.id]?.length || 0}</span>
          </h3>
          <div className="space-y-2">
            {byStatus[col.id]?.map((task: any) => {
              const Icon = icons[task.status] || Clock;
              return (
                <motion.div key={task.id} layout onClick={() => setSelected(task)}
                  className="bg-gray-850 p-3 rounded-lg cursor-pointer hover:bg-gray-800 transition-colors border border-gray-800">
                  <div className="flex items-start justify-between mb-1">
                    <span className="text-xs text-gray-500">{task.taskId}</span>
                    <Icon className={`w-3.5 h-3.5 ${task.status === 'COMPLETED' ? 'text-emerald-400' : task.status === 'FAILED' ? 'text-red-400' : task.status === 'RUNNING' ? 'text-amber-400' : 'text-gray-500'}`} />
                  </div>
                  <p className="text-sm font-medium mb-1">{task.title}</p>
                  <p className="text-xs text-gray-500 line-clamp-2">{task.description}</p>
                  {task.assignedAgent && (
                    <div className="mt-2 flex items-center gap-1">
                      <span className="text-[10px] bg-indigo-900/50 text-indigo-400 px-1.5 py-0.5 rounded">{task.assignedAgent}</span>
                      {task.retryCount > 0 && <span className="text-[10px] bg-red-900/50 text-red-400 px-1.5 py-0.5 rounded">Retry {task.retryCount}</span>}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      ))}

      <AnimatePresence>
        {selected && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setSelected(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="card w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
              <h3 className="font-semibold mb-2">{selected.title}</h3>
              <p className="text-sm text-gray-400 mb-4">{selected.description}</p>
              <div className="flex gap-2">
                {selected.status === 'FAILED' && (
                  <button onClick={() => { onRetry(selected.id); setSelected(null); }} className="btn-primary flex items-center gap-2">
                    <RotateCcw className="w-4 h-4" /> Retry
                  </button>
                )}
                <button onClick={() => { onSkip(selected.id); setSelected(null); }} className="btn-secondary flex items-center gap-2">
                  <SkipForward className="w-4 h-4" /> Skip
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}