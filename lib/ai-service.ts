import { AIMessage, getAIModel, getAIProvider, getOpenRouterBaseUrl, getOpenRouterHeaders, getOllamaBaseUrl } from './ai-provider';

export type ModelResult = { text: string; raw: unknown };
type OllamaResponse = { message?: { content?: string }; done?: boolean; error?: string };
type OpenRouterResponse = { choices?: { message?: { content?: string | { type: string; text?: string }[] } }[]; error?: { message?: string; code?: string } };

function providerError(error: unknown): Error { return error instanceof Error ? error : new Error('AI provider request failed.'); }
function responseError(provider: string, status: number, body: string): Error {
  if (status === 401 || status === 403) return new Error(`${provider} authentication failed. Check the server environment variable.`);
  if (status === 429) return new Error(`${provider} rate limit reached. Try again shortly.`);
  if (status >= 500) return new Error(`${provider} is temporarily unavailable. Try again shortly.`);
  return new Error(`${provider} request failed (${status}): ${body.slice(0, 180) || 'Unknown provider error.'}`);
}
function openRouterText(response: OpenRouterResponse): string {
  const content = response.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) return content.map((part) => part.text || '').join('').trim();
  return '';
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
  async generate(system: string, user: string, temperature = 0.2): Promise<ModelResult> {
    const provider = getAIProvider();
    const messages: AIMessage[] = [{ role: 'system', content: system }, { role: 'user', content: user }];
    try {
      if (provider === 'OPENROUTER') {
        const response = await fetch(`${getOpenRouterBaseUrl()}/chat/completions`, { method: 'POST', headers: getOpenRouterHeaders(), body: JSON.stringify({ model: getAIModel(), messages, temperature, stream: false }) });
        const body = await response.text();
        if (!response.ok) throw responseError('OpenRouter', response.status, body);
        const raw = JSON.parse(body) as OpenRouterResponse;
        if (raw.error) throw new Error(raw.error.message || 'OpenRouter returned an error.');
        const text = openRouterText(raw);
        if (!text) throw new Error('OpenRouter returned an empty response.');
        return { text, raw };
      }
      const response = await fetch(`${getOllamaBaseUrl()}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: getAIModel(), messages, stream: false, options: { temperature } }) });
      const body = await response.text();
      if (!response.ok) { if (response.status === 404 || body.toLowerCase().includes('not found')) throw new Error('Ollama model not found. Run the required Ollama model first.'); throw responseError('Ollama', response.status, body); }
      const raw = JSON.parse(body) as OllamaResponse;
      const text = raw.message?.content?.trim() || '';
      if (!text) throw new Error('Ollama returned an empty response.');
      return { text, raw };
    } catch (error) { if (error instanceof TypeError) throw new Error(`${provider} network request failed.`); throw providerError(error); }
  }

  async generateStructured<T>(system: string, user: string, temperature = 0.2, validate?: (value: unknown) => value is T): Promise<T> {
    const result = await this.generate(`${system}\nReturn ONLY valid JSON.`, user, temperature);
    return parseStructured(result.text, validate);
  }

  async *stream(system: string, user: string, temperature = 0.2): AsyncGenerator<string> {
    const provider = getAIProvider();
    const messages: AIMessage[] = [{ role: 'system', content: system }, { role: 'user', content: user }];
    try {
      const response = provider === 'OPENROUTER'
        ? await fetch(`${getOpenRouterBaseUrl()}/chat/completions`, { method: 'POST', headers: getOpenRouterHeaders(), body: JSON.stringify({ model: getAIModel(), messages, temperature, stream: true }) })
        : await fetch(`${getOllamaBaseUrl()}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: getAIModel(), messages, stream: true, options: { temperature } }) });
      if (!response.ok || !response.body) throw responseError(provider, response.status, await response.text());
      const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = '';
      while (true) { const { done, value } = await reader.read(); if (done) break; buffer += decoder.decode(value, { stream: true }); const lines = buffer.split('\n'); buffer = lines.pop() || ''; for (const line of lines) { const payload = provider === 'OPENROUTER' ? line.replace(/^data:\s*/, '').trim() : line.trim(); if (!payload || payload === '[DONE]') continue; const chunk = JSON.parse(payload) as OpenRouterResponse & OllamaResponse; const text = provider === 'OPENROUTER' ? openRouterText({ choices: chunk.choices }) : chunk.message?.content || ''; if (text) yield text; } }
      if (buffer.trim() && buffer.trim() !== '[DONE]') { const payload = provider === 'OPENROUTER' ? buffer.replace(/^data:\s*/, '').trim() : buffer.trim(); const chunk = JSON.parse(payload) as OpenRouterResponse & OllamaResponse; const text = provider === 'OPENROUTER' ? openRouterText({ choices: chunk.choices }) : chunk.message?.content || ''; if (text) yield text; }
    } catch (error) { if (error instanceof TypeError) throw new Error(`${provider} network request failed.`); throw providerError(error); }
  }
}
export const aiService = new AIService();
