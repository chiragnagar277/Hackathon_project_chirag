import { NextResponse } from 'next/server';

const store = globalThis as typeof globalThis & { __projects?: any[] };
export async function GET(_: Request, context: { params: Promise<{ id: string }> }) { const { id } = await context.params; const project = (store.__projects || []).find((item) => item.id === id); return project ? NextResponse.json(project) : NextResponse.json({ error: 'Project not found.' }, { status: 404 }); }