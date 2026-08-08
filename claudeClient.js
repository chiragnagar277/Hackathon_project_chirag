// Thin wrapper around the Anthropic Messages API. The API key lives only
// in this process's environment and is never sent to the frontend.

const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-4-6';
const API_URL = 'https://api.anthropic.com/v1/messages';

async function callClaude(system, userText, opts) {
  opts = opts || {};
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY is not configured on the server.');
  }

  const started = Date.now();
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: opts.maxTokens || 1500,
      system: system,
      messages: [{ role: 'user', content: userText }],
    }),
  });

  const durationMs = Date.now() - started;

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const err = new Error('Claude API request failed (' + res.status + '): ' + text.slice(0, 300));
    err.durationMs = durationMs;
    throw err;
  }

  const data = await res.json();
  const text = (data.content || [])
    .map((block) => block.text || '')
    .join('\n')
    .trim();

  if (!text) {
    const err = new Error('Claude API returned an empty response.');
    err.durationMs = durationMs;
    throw err;
  }

  if (opts.json) {
    const parsed = parseJsonLoosely(text);
    if (!parsed) {
      const err = new Error('Could not parse model output as JSON.');
      err.durationMs = durationMs;
      err.rawText = text;
      throw err;
    }
    return { value: parsed, raw: text, durationMs };
  }

  const cleaned = text.replace(/^```[a-zA-Z]*\n?/, '').replace(/```$/, '').trim();
  return { value: cleaned, raw: text, durationMs };
}

function parseJsonLoosely(text) {
  let clean = text.replace(/^```json/i, '').replace(/^```/, '').replace(/```$/, '').trim();
  const braceStart = clean.indexOf('{');
  const bracketStart = clean.indexOf('[');
  let start = braceStart;
  if (start === -1 || (bracketStart !== -1 && bracketStart < start)) start = bracketStart;
  const end = Math.max(clean.lastIndexOf('}'), clean.lastIndexOf(']'));
  if (start === -1 || end === -1) return null;
  clean = clean.slice(start, end + 1);
  try {
    return JSON.parse(clean);
  } catch (e) {
    return null;
  }
}

module.exports = { callClaude };
