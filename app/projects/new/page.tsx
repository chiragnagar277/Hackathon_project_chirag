'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { Sidebar } from '../../../components/layout/Sidebar';

export default function NewProject() {
  const router = useRouter();
  const [goal, setGoal] = useState(''); const [name, setName] = useState(''); const [loading, setLoading] = useState(false);
  async function handleSubmit(event: FormEvent) { event.preventDefault(); setLoading(true); const response = await fetch('/api/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name || goal.slice(0, 50), description: goal }) }); const project = await response.json(); if (response.ok) router.push(`/projects/${project.id}`); else setLoading(false); }
  return <div className="flex h-screen bg-gray-950"><Sidebar /><main className="flex-1 overflow-auto p-6"><div className="max-w-2xl mx-auto"><h1 className="text-2xl font-bold mb-2">Create New Project</h1><p className="text-gray-500 mb-8">Describe what you want to build and let the AI handle the rest.</p><form onSubmit={handleSubmit} className="space-y-6"><div><label className="block text-sm font-medium mb-2" htmlFor="goal">What do you want me to create?</label><textarea id="goal" value={goal} onChange={(event) => setGoal(event.target.value)} className="w-full h-32 bg-gray-900 border border-gray-800 rounded-lg p-4 resize-none" required /></div><div><label className="block text-sm font-medium mb-2" htmlFor="name">Project Name</label><input id="name" value={name} onChange={(event) => setName(event.target.value)} className="w-full bg-gray-900 border border-gray-800 rounded-lg p-3" /></div><button type="submit" disabled={loading || !goal.trim()} className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50"><Sparkles className="w-4 h-4" />{loading ? 'Creating...' : 'Start Autonomous Task'}</button></form></div></main></div>;
}