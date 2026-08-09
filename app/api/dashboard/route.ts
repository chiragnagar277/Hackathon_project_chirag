import { NextResponse } from 'next/server';
import { getStore } from '../../../lib/store';

type Health = { status: 'CONNECTED' | 'CONNECTING' | 'DISCONNECTED'; detail: string };

async function checkOllama(): Promise<Health> {
  const baseUrl = (process.env.OLLAMA_BASE_URL || 'http://localhost:11434').replace(/\/$/, '');
  const model = process.env.OLLAMA_MODEL || 'llama3.2';
  try {
    const response = await fetch(`${baseUrl}/api/tags`, { cache: 'no-store', signal: AbortSignal.timeout(1800) });
    if (!response.ok) return { status: 'DISCONNECTED', detail: 'Ollama is not responding' };
    const data = await response.json() as { models?: { name: string }[] };
    const available = (data.models || []).some((item) => item.name === model || item.name.startsWith(`${model}:`));
    return available ? { status: 'CONNECTED', detail: `${model} ready` } : { status: 'CONNECTING', detail: `${model} is not installed` };
  } catch {
    return { status: 'DISCONNECTED', detail: 'Ollama is offline' };
  }
}

async function checkBreeth(): Promise<Health> {
  const baseUrl = process.env.BREETH_BASE_URL?.replace(/\/$/, '');
  if (!baseUrl) return { status: 'DISCONNECTED', detail: 'No Breeth endpoint configured' };
  try {
    const response = await fetch(`${baseUrl}/health`, { cache: 'no-store', signal: AbortSignal.timeout(1800) });
    return response.ok ? { status: 'CONNECTED', detail: 'Memory service ready' } : { status: 'DISCONNECTED', detail: 'Memory service unavailable' };
  } catch {
    return { status: 'DISCONNECTED', detail: 'Memory service unavailable' };
  }
}

export async function GET() {
  const store = getStore();
  const [ollama, breeth] = await Promise.all([checkOllama(), checkBreeth()]);
  const projects = store.projects;
  const tasks = projects.flatMap((project) => project.tasks || []);
  const activeAgent = store.agents.find((agent) => agent.status === 'RUNNING');
  const activeProject = projects.find((project) => store.running.has(project.id));

  return NextResponse.json({
    stats: {
      projects: projects.length,
      activeTasks: tasks.filter((task) => task.status === 'RUNNING').length,
      completedTasks: tasks.filter((task) => task.status === 'COMPLETED').length,
      executions: store.executions.length,
    },
    projects,
    activity: store.logs.slice(-8).reverse(),
    agents: store.agents,
    executionState: activeAgent || activeProject ? 'EXECUTING' : projects.some((project) => project.status === 'FAILED') || store.logs.some((log) => log.level === 'ERROR') ? 'ERROR' : store.executions.some((execution) => execution.status === 'COMPLETED') ? 'COMPLETE' : 'STANDBY',
    activeAgent: activeAgent?.role || null,
    health: {
      aiService: ollama,
      ollama,
      breeth,
      database: { status: 'CONNECTED', detail: 'In-memory store ready' } satisfies Health,
      next: { status: 'CONNECTED', detail: 'Dashboard server ready' } satisfies Health,
    },
    provider: { name: 'LOCAL / OLLAMA', model: process.env.OLLAMA_MODEL || 'llama3.2', ...ollama },
  });
}