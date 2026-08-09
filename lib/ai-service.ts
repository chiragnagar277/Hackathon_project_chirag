export type ModelResult = { text: string; raw: unknown };
type OllamaResponse = { message?: { content?: string }; done?: boolean; error?: string };

function providerError(error: unknown): Error {
  if (error instanceof TypeError) return new Error('Ollama is not running. Start Ollama and try again.');
  return error instanceof Error ? error : new Error('AI provider request failed.');
}

export function parseStructured<T>(text: string, validate?: (value: unknown) => value is T): T {
  const starts = [text.indexOf('{'), text.indexOf('[')].filter((value) => value >= 0);
  const start = starts.length ? Math.min(...starts) : -1;
  const end = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'));
  if (start < 0 || end < start) throw new Error('AI provider returned invalid structured output.');
  try {
    const parsed: unknown = JSON.parse(text.slice(start, end + 1));
    if (validate && !validate(parsed)) throw new Error('AI provider returned an unexpected structured response.');
    return parsed as T;
  } catch (error) { throw error instanceof Error && error.message.includes('unexpected') ? error : new Error('AI provider returned malformed JSON.'); }
}

export class AIService {
  private readonly baseUrl = (process.env.OLLAMA_BASE_URL || 'http://localhost:11434').replace(/\/$/, '');
  private readonly model = process.env.OLLAMA_MODEL || 'llama3.2';

  async generate(system: string, user: string, temperature = 0.2): Promise<ModelResult> {
    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: this.model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], stream: false, options: { temperature } }) });
      if (!response.ok) { const body = await response.text(); if (response.status === 404 || body.toLowerCase().includes('not found')) throw new Error('Model not found. Run the required Ollama model first.'); throw new Error(`Ollama request failed (${response.status}).`); }
      const raw = await response.json() as OllamaResponse;
      const text = raw.message?.content?.trim() || '';
      if (!text) throw new Error('Ollama returned an empty response.');
      return { text, raw };
    } catch (error) { throw providerError(error); }
  }

  async generateStructured<T>(system: string, user: string, temperature = 0.2, validate?: (value: unknown) => value is T): Promise<T> {
    const result = await this.generate(`${system}\nReturn ONLY valid JSON.`, user, temperature);
    return parseStructured(result.text, validate);
  }

  async *stream(system: string, user: string, temperature = 0.2): AsyncGenerator<string> {
    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: this.model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], stream: true, options: { temperature } }) });
      if (!response.ok || !response.body) throw new Error(response.status === 404 ? 'Model not found. Run the required Ollama model first.' : `Ollama request failed (${response.status}).`);
      const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = '';
      while (true) { const { done, value } = await reader.read(); if (done) break; buffer += decoder.decode(value, { stream: true }); for (const line of buffer.split('\n').slice(0, -1)) { if (!line.trim()) continue; const chunk = JSON.parse(line) as OllamaResponse; if (chunk.error) throw new Error(chunk.error); if (chunk.message?.content) yield chunk.message.content; } buffer = buffer.slice(buffer.lastIndexOf('\n') + 1); }
      if (buffer.trim()) { const chunk = JSON.parse(buffer) as OllamaResponse; if (chunk.message?.content) yield chunk.message.content; }
    } catch (error) { throw providerError(error); }
  }
}
export const aiService = new AIService();
