export type AIProviderName = 'OPENROUTER' | 'OLLAMA';
export type AIMessage = { role: 'system' | 'user' | 'assistant'; content: string };

export function getAIProvider(): AIProviderName {
  return process.env.OPENROUTER_API_KEY?.trim() ? 'OPENROUTER' : 'OLLAMA';
}

export function getAIModel(): string {
  return getAIProvider() === 'OPENROUTER'
    ? process.env.OPENROUTER_MODEL || 'openrouter/free'
    : process.env.OLLAMA_MODEL || 'llama3.2';
}

export function getOllamaBaseUrl(): string {
  return (process.env.OLLAMA_BASE_URL || 'http://localhost:11434').replace(/\/$/, '');
}

export function getOpenRouterBaseUrl(): string {
  return 'https://openrouter.ai/api/v1';
}

export function getOpenRouterHeaders(): HeadersInit {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key) throw new Error('OpenRouter API key is not configured.');
  return {
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    'X-Title': 'Devil Guddu',
  };
}