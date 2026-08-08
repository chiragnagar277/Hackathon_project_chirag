'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FolderKanban, Plus } from 'lucide-react';
import { Sidebar } from '../components/layout/Sidebar';

type Project = { id: string; name: string; description: string; status: string; progress: number };

export default function Dashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  useEffect(() => { fetch('/api/projects').then((r) => r.json()).then(setProjects).catch(() => setProjects([])); }, []);
  const count = (status: string) => projects.filter((project) => project.status === status).length;

  return <div className="flex h-screen bg-gray-950"><Sidebar /><main className="flex-1 overflow-auto p-6"><div className="max-w-6xl mx-auto">
    <div className="flex items-center justify-between mb-8"><h1 className="text-2xl font-bold">Dashboard</h1><Link href="/projects/new" className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" /> New Project</Link></div>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">{[['Total Projects', projects.length, 'text-indigo-400'], ['Running', count('RUNNING'), 'text-amber-400'], ['Completed', count('COMPLETED'), 'text-emerald-400'], ['Failed', count('FAILED'), 'text-red-400']].map(([label, value, color]) => <div className="card" key={String(label)}><div className={`text-3xl font-bold ${color}`}>{value}</div><div className="text-sm text-gray-500">{label}</div></div>)}</div>
    <h2 className="text-lg font-semibold mb-4">Recent Projects</h2><div className="grid gap-4">{projects.slice(0, 5).map((project) => <Link key={project.id} href={`/projects/${project.id}`} className="card hover:border-indigo-600/50 transition-colors"><div className="flex items-center justify-between gap-4"><div className="flex items-center gap-3 min-w-0"><FolderKanban className="w-5 h-5 text-indigo-500 shrink-0" /><div className="min-w-0"><h3 className="font-medium truncate">{project.name}</h3><p className="text-sm text-gray-500 line-clamp-1">{project.description}</p></div></div><span className="text-xs px-2 py-1 rounded-full bg-gray-800 text-gray-400 shrink-0">{project.status}</span></div></Link>)}</div>
  </div></main></div>;
}