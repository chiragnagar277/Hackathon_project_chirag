'use client';
import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Target, ListTodo, Code, Bug, CheckCircle2, XCircle, FileText, Brain, AlertTriangle, Play } from 'lucide-react';

const logIcons: any = {
  GOAL_ANALYZED: Target, PLAN_GENERATED: ListTodo, TASK_STARTED: Play, TASK_COMPLETED: CheckCircle2,
  TASK_FAILED: XCircle, AGENT_ASSIGNED: Sparkles, TOOL_CALLED: Code, TOOL_COMPLETED: CheckCircle2,
  ERROR_DETECTED: AlertTriangle, ERROR_FIXED: Bug, FILE_CREATED: FileText, FILE_MODIFIED: FileText,
  MEMORY_STORED: Brain, VALIDATION_PASSED: CheckCircle2, VALIDATION_FAILED: XCircle, PROJECT_COMPLETED: CheckCircle2,
};

const logColors: any = { SUCCESS: 'text-emerald-400', ERROR: 'text-red-400', WARN: 'text-amber-400', INFO: 'text-gray-400', DEBUG: 'text-gray-500' };

export function ActivityStream({ logs }: any) {
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [logs]);

  return (
    <div className="card h-96 flex flex-col">
      <h3 className="font-semibold mb-3 flex items-center gap-2"><Sparkles className="w-4 h-4 text-indigo-400" />Activity Log</h3>
      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-1 pr-2">
        <AnimatePresence>
          {logs.map((log: any) => {
            const Icon = logIcons[log.type] || Sparkles;
            const color = logColors[log.level] || 'text-gray-400';
            return (
              <motion.div key={log.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                className="flex items-start gap-2 p-2 rounded-lg hover:bg-gray-850 transition-colors">
                <Icon className={`w-4 h-4 mt-0.5 ${color}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-300">{log.message}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-gray-600">{new Date(log.timestamp).toLocaleTimeString()}</span>
                    {log.agentType && <span className="text-[10px] text-indigo-400 bg-indigo-900/30 px-1 rounded">{log.agentType}</span>}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}