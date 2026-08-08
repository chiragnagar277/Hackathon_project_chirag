import { NextResponse } from 'next/server';

type Project = { id: string; name: string; description: string; status: string; progress: number; tasks: { id: string; title: string; description: string; status: string }[] };
const store = globalThis as typeof globalThis & { __projects?: Project[] };
store.__projects ??= [];
const projects = () => store.__projects as Project[];

export async function GET() { return NextResponse.json(projects()); }
export async function POST(request: Request) { const body = await request.json(); if (!body.description?.trim()) return NextResponse.json({ error: 'Description is required.' }, { status: 400 }); const project: Project = { id: crypto.randomUUID(), name: body.name || body.description.slice(0, 50), description: body.description, status: 'DRAFT', progress: 0, tasks: [{ id: crypto.randomUUID(), title: 'Analyze project goal', description: 'Prepare an execution plan.', status: 'PENDING' }, { id: crypto.randomUUID(), title: 'Generate project output', description: 'Build the requested experience.', status: 'PENDING' }] }; projects().unshift(project); return NextResponse.json(project, { status: 201 }); }