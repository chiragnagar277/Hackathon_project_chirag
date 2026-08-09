import { NextResponse } from 'next/server';
import { getStore } from '../../../../lib/store';

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) { const { id } = await context.params; const project = getStore().projects.find((item) => item.id === id); if (!project) return NextResponse.json({ error: 'Project not found.' }, { status: 404 }); return NextResponse.json({ ...project, logs: getStore().logs.filter((log) => log.projectId === id), executions: getStore().executions.filter((execution) => execution.projectId === id) }); }
