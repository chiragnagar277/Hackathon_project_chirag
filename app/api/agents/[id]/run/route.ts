import { NextResponse } from 'next/server';
import { runAgentExecution } from '../../../../../lib/agent-orchestrator';
import { getStore } from '../../../../../lib/store';

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) { const { id } = await context.params; const agent = getStore().agents.find((item) => item.id === id); if (!agent) return NextResponse.json({ error: 'Agent not found.' }, { status: 404 }); const body = await request.json(); if (!body.input?.trim()) return NextResponse.json({ error: 'Input is required.' }, { status: 400 }); try { const output = await runAgentExecution(id, body.input); return NextResponse.json({ output, agent }); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Agent execution failed.' }, { status: 502 }); } }
