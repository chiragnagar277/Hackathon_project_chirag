'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Activity, ArrowLeft, Check, CheckCircle2, Circle, Clock3, MoreHorizontal, Play, RefreshCw, Sparkles, Target, Zap } from 'lucide-react';
import { AppShell } from '../../../components/layout/AppShell';

type Task = { id: string; title: string; description: string; status: string; assignedAgent?: string };
type Log = { id: string; message: string; level: string; createdAt: string; event: string };
type Project = { id: string; name: string; description: string; status: string; progress: number; tasks: Task[]; logs?: Log[] };

const statusTone: Record<string, string> = {
  DRAFT: 'border-slate-400/20 bg-slate-400/10 text-slate-300',
  RUNNING: 'border-cyan-400/20 bg-cyan-400/10 text-cyan-300',
  COMPLETED: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300',
  FAILED: 'border-rose-400/20 bg-rose-400/10 text-rose-300',
  PAUSED: 'border-amber-400/20 bg-amber-400/10 text-amber-300',
  PLANNING: 'border-cyan-400/20 bg-cyan-400/10 text-cyan-300',
  REVIEWING: 'border-violet-400/20 bg-violet-400/10 text-violet-300',
};

function Badge({ value }: { value: string }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${statusTone[value] || statusTone.DRAFT}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{value}</span>;
}

function TaskIcon({ status }: { status: string }) {
  if (status === 'COMPLETED') return <span className="rounded-lg bg-emerald-400/10 p-2 text-emerald-300"><Check className="h-4 w-4" /></span>;
  if (status === 'RUNNING') return <span className="rounded-lg bg-cyan-400/10 p-2 text-cyan-300"><Zap className="h-4 w-4 animate-pulse" /></span>;
  return <span className="rounded-lg bg-white/[.06] p-2 text-slate-500"><Circle className="h-4 w-4" /></span>;
}

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);
  const load = useCallback(() => {
    setLoading(true);
    fetch(`/api/projects/${id}`)
      .then((response) => { if (!response.ok) throw new Error('Project could not be loaded'); return response.json(); })
      .then(setProject)
      .catch((reason) => setError(reason.message))
      .finally(() => setLoading(false));
  }, [id]);
  useEffect(load, [load]);
  useEffect(() => { if (!project || !['PLANNING', 'RUNNING', 'REVIEWING'].includes(project.status)) return; const timer = window.setInterval(load, 1000); return () => window.clearInterval(timer); }, [project, load]);
  const completed = useMemo(() => project?.tasks?.filter((task) => task.status === 'COMPLETED').length || 0, [project]);
  const current = project?.tasks?.find((task) => task.status === 'RUNNING');
  async function startProject() { setStarting(true); setError(''); try { const response = await fetch(`/api/projects/${id}/start`, { method: 'POST' }); const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Could not start project'); setProject(data); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not start project'); } finally { setStarting(false); } }

  if (loading) return <AppShell breadcrumb="Project"><main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-10"><div className="card h-72 animate-pulse bg-white/[.03]" /></main></AppShell>;
  if (error || !project) return <AppShell breadcrumb="Project"><main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-10"><div className="card flex flex-col items-center gap-4 py-16 text-center"><RefreshCw className="h-7 w-7 text-rose-300" /><p className="text-slate-300">{error || 'Project not found'}</p><button className="btn-secondary" onClick={load}>Retry</button></div></main></AppShell>;

  return <AppShell breadcrumb={`Projects / ${project.name}`}>
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-10 lg:py-9">
      <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-200"><ArrowLeft className="h-4 w-4" /> All projects</Link>
      <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end"><div className="flex items-start gap-4"><div className="mt-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400/20 to-violet-500/20 text-cyan-300"><Target className="h-6 w-6" /></div><div><div className="mb-2 flex flex-wrap items-center gap-3"><h1 className="text-3xl font-semibold tracking-tight text-white">{project.name}</h1><Badge value={project.status} /></div><p className="max-w-2xl text-sm text-slate-400">{project.description}</p><p className="mt-3 text-xs text-slate-600">Project workspace <span className="mx-2">·</span> Data synced from the active API</p></div></div><button className="btn-primary inline-flex items-center gap-2" onClick={startProject} disabled={starting || project.status !== 'DRAFT'}><Play className="h-4 w-4" /> {starting ? 'Starting...' : project.status === 'DRAFT' ? 'Run project' : 'Execution active'}</button></div>
      <div className="panel-grid"><div className="space-y-4">
        <section className="card p-5 sm:p-6"><div className="mb-6 flex items-start justify-between"><div><div className="eyebrow mb-2">Execution progress</div><h2 className="text-lg font-semibold text-white">Project status</h2></div><div className="text-right"><div className="text-4xl font-semibold tracking-tight text-white">{project.progress || 0}<span className="text-xl text-slate-500">%</span></div><div className="text-xs text-slate-500">overall progress</div></div></div><div className="mb-3 h-2 overflow-hidden rounded-full bg-white/[.07]"><div className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 transition-all duration-700" style={{ width: `${project.progress || 0}%` }} /></div><div className="flex justify-between text-xs text-slate-500"><span>{completed} of {project.tasks?.length || 0} tasks completed</span><span>{current ? 'Execution in progress' : 'Awaiting execution'}</span></div><div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3"><div className="rounded-xl border border-white/[.06] bg-white/[.025] p-3"><div className="text-lg font-semibold text-white">{project.tasks?.length || 0}</div><div className="text-xs text-slate-500">Total tasks</div></div><div className="rounded-xl border border-white/[.06] bg-white/[.025] p-3"><div className="text-lg font-semibold text-emerald-300">{completed}</div><div className="text-xs text-slate-500">Completed</div></div><div className="rounded-xl border border-white/[.06] bg-white/[.025] p-3"><div className="text-lg font-semibold text-cyan-300">{current ? 'Live' : 'Idle'}</div><div className="text-xs text-slate-500">Agent state</div></div></div></section>
  <section className="card p-5 sm:p-6"><div className="mb-5 flex items-center justify-between"><div><div className="eyebrow mb-2">Execution plan</div><h2 className="text-lg font-semibold text-white">Tasks</h2></div><span className="rounded-lg bg-white/[.05] px-2.5 py-1 text-xs text-slate-400">{project.tasks?.length || 0} steps</span></div>{project.tasks?.length ? <div className="space-y-2">{project.tasks.map((task) => <div className={`group flex items-start gap-3 rounded-xl border p-3.5 transition ${task.status === 'RUNNING' ? 'border-cyan-400/25 bg-cyan-400/[.04] shadow-[0_0_30px_rgba(34,211,238,.06)]' : 'border-white/[.06] bg-white/[.02] hover:bg-white/[.04]'}`} key={task.id}><TaskIcon status={task.status} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-medium text-slate-100">{task.title}</h3><Badge value={task.status} /></div><p className="mt-1 text-xs leading-5 text-slate-500">{task.description}</p>{task.assignedAgent && <span className="mt-2 inline-block text-[10px] text-indigo-300">{task.assignedAgent}</span>}</div><button aria-label={`Actions for ${task.title}`} className="rounded-lg p-1.5 text-slate-600 opacity-0 transition hover:bg-white/[.08] hover:text-slate-300 group-hover:opacity-100"><MoreHorizontal className="h-4 w-4" /></button></div>)}</div> : <div className="py-10 text-center text-sm text-slate-500">No tasks have been added yet.</div>}</section>
      </div><aside className="space-y-4"><section className="card relative overflow-hidden bg-gradient-to-br from-indigo-500/15 via-[#111722] to-cyan-500/[.04] p-5 sm:p-6"><div className="relative"><div className="mb-6 flex items-center justify-between"><div><div className="eyebrow mb-2">Autonomous layer</div><h2 className="text-lg font-semibold text-white">AI execution</h2></div><div className="ai-orb flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-cyan-300 to-indigo-600 shadow-[0_0_30px_rgba(99,102,241,.45)]"><Sparkles className="h-5 w-5 text-white" /></div></div><div className="mb-1 flex items-center gap-2 text-sm text-emerald-300"><span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_10px_#6ee7b7]" /> {current ? 'Agent online' : 'Agent standing by'}</div><p className="mt-5 text-xs text-slate-500">Currently working on</p><p className="mt-1 truncate text-sm font-medium text-white">{current?.title || 'Waiting for project execution'}</p><div className="mt-6"><div className="mb-2 flex justify-between text-xs text-slate-400"><span>Progress</span><span>{project.progress || 0}%</span></div><div className="h-1.5 rounded-full bg-white/[.08]"><div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-indigo-500" style={{ width: `${project.progress || 0}%` }} /></div></div></div></section><section className="card p-5"><div className="mb-4 flex items-center gap-2"><Activity className="h-4 w-4 text-cyan-300" /><h2 className="text-sm font-semibold text-white">Agent activity</h2></div><div className="max-h-64 space-y-3 overflow-y-auto text-xs text-slate-500">{project.logs?.length ? project.logs.slice().reverse().map((log) => <div className="flex gap-3" key={log.id}><span className={log.level === 'ERROR' ? 'text-rose-300' : log.level === 'SUCCESS' ? 'text-emerald-300' : 'text-cyan-300'}>●</span><div><p className="text-slate-300">{log.message}</p><time className="text-[10px] text-slate-600">{new Date(log.createdAt).toLocaleTimeString()}</time></div></div>) : <div className="flex gap-3"><Clock3 className="h-4 w-4 shrink-0 text-slate-600" /><span>Execution events will appear here</span></div>}</div></section></aside></div>
    </main>
  </AppShell>;
}
