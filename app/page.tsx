'use client';

import { useEffect, useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { AppShell } from '../components/layout/AppShell';
import { AgentPipeline, HeroVisual, ProviderCard, RecentActivity, RecentProjects, StatsGrid, SystemStatus } from '../components/dashboard/DashboardPanels';

type DashboardData = {
  stats: { projects: number; activeTasks: number; completedTasks: number; executions: number };
  projects: { id: string; name: string; status: string; progress: number; updatedAt: string; tasks?: { status: string }[] }[];
  activity: { id: string; message: string; level: string; createdAt: string }[];
  agents: { id: string; name: string; role: string; status: string }[];
  executionState: 'EXECUTING' | 'COMPLETE' | 'ERROR' | 'STANDBY';
  activeAgent: string | null;
  health: Record<string, { status: 'CONNECTED' | 'CONNECTING' | 'DISCONNECTED'; detail: string }>;
  provider: { name: string; model: string; status: 'CONNECTED' | 'CONNECTING' | 'DISCONNECTED'; detail: string };
};

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  const [testing, setTesting] = useState(false);
  const load = async () => { try { const response = await fetch('/api/dashboard', { cache: 'no-store' }); if (!response.ok) throw new Error('Unable to load dashboard'); setData(await response.json()); setError(''); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to load dashboard'); } };
  useEffect(() => { void load(); const timer = window.setInterval(() => void load(), 4000); return () => window.clearInterval(timer); }, []);
  async function testConnection() { setTesting(true); await fetch('/api/ai/connection').catch(() => undefined); await load(); setTesting(false); }

  return <AppShell breadcrumb="Dashboard"><main className="dashboard-main">
    <div className="dashboard-hero"><div><div className="eyebrow mb-3">Autonomous system</div><h1>Good to see you, <span>builder.</span></h1><p>Turn an idea into a living project with an autonomous execution plan.</p></div><Link href="/projects/new" className="btn-primary inline-flex items-center gap-2"><Plus className="h-4 w-4" /> New project</Link></div>
    {error ? <div className="dashboard-card flex items-center justify-between gap-4 p-5 text-sm text-rose-200"><span>{error}</span><button className="btn-secondary inline-flex items-center gap-2" onClick={() => void load()}><RefreshCw className="h-4 w-4" /> Retry</button></div> : !data ? <div className="dashboard-card h-96 animate-pulse" /> : <>
      <div className="dashboard-command-layout"><div className="dashboard-left"><HeroVisual active={data.executionState === 'EXECUTING'} state={data.executionState} activeAgent={data.activeAgent} /><AgentPipeline agents={data.agents} activeAgent={data.activeAgent} /></div><aside className="dashboard-right"><SystemStatus health={data.health} /><RecentActivity activity={data.activity} /><ProviderCard provider={data.provider} onTest={() => void testConnection()} testing={testing} /></aside></div>
      <StatsGrid stats={data.stats} />
      <RecentProjects projects={data.projects} />
    </>}
    <footer className="dashboard-footer">Built with <span>♥</span> by Devil Guddu</footer>
  </main></AppShell>;
}