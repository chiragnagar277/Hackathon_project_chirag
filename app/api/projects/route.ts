import { NextResponse } from 'next/server';
import { getStore, now } from '../../../lib/store';

export async function GET() { return NextResponse.json(getStore().projects); }
export async function POST(request: Request) { const body = await request.json(); if (!body.description?.trim()) return NextResponse.json({ error: 'Description is required.' }, { status: 400 }); const timestamp = now(); const project = { id: crypto.randomUUID(), name: body.name || body.description.slice(0, 50), description: body.description, status: 'DRAFT' as const, progress: 0, tasks: [], createdAt: timestamp, updatedAt: timestamp }; getStore().projects.unshift(project); return NextResponse.json(project, { status: 201 }); }
