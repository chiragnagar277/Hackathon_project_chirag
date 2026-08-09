import { NextResponse } from 'next/server';

export async function GET() {
  const baseUrl = (process.env.OLLAMA_BASE_URL || 'http://localhost:11434').replace(/\/$/, '');
  const model = process.env.OLLAMA_MODEL || 'llama3.2';
  try {
    const response = await fetch(`${baseUrl}/api/tags`, { cache: 'no-store' });
    if (!response.ok) return NextResponse.json({ connected: false, error: 'Ollama is not running. Start Ollama and try again.' }, { status: 503 });
    const data = await response.json() as { models?: { name: string }[] };
    const available = (data.models || []).some((item) => item.name === model || item.name.startsWith(`${model}:`));
    if (!available) return NextResponse.json({ connected: true, modelAvailable: false, error: 'Model not found. Run the required Ollama model first.' }, { status: 503 });
    return NextResponse.json({ connected: true, modelAvailable: true, ready: true, provider: 'LOCAL / OLLAMA', model });
  } catch { return NextResponse.json({ connected: false, error: 'Ollama is not running. Start Ollama and try again.' }, { status: 503 }); }
}