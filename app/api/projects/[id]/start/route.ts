import { NextResponse } from 'next/server';
import { runProject } from '../../../../../lib/agent-orchestrator';
import { getStore } from '../../../../../lib/store';

export async function POST(_: Request, context: { params: Promise<{ id: string }> }) { const { id } = await context.params; const project = getStore().projects.find((item) => item.id === id); if (!project) return NextResponse.json({ error: 'Project not found.' }, { status: 404 }); if (project.status === 'COMPLETED') return NextResponse.json({ error: 'Project is already completed.' }, { status: 409 }); void runProject(project); return NextResponse.json(project); }
