// deno-lint-ignore-file no-explicit-any
declare const Deno: any;

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';

export type ChatMsg = { role: 'system' | 'user' | 'assistant'; content: string };

export async function callGroq(
  messages: ChatMsg[],
  opts: {
    model?: string;
    jsonMode?: boolean;
    maxTokens?: number;
    temperature?: number;
  } = {},
): Promise<string> {
  const key = Deno.env.get('GROQ_API_KEY');
  if (!key) throw new Error('GROQ_API_KEY not set');
  const r = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: opts.model ?? 'llama-3.3-70b-versatile',
      messages,
      max_tokens: opts.maxTokens ?? 1024,
      ...(opts.temperature !== undefined ? { temperature: opts.temperature } : {}),
      ...(opts.jsonMode ? { response_format: { type: 'json_object' } } : {}),
    }),
  });
  if (!r.ok) {
    const text = await r.text();
    throw new Error(`Groq ${r.status}: ${text}`);
  }
  const json = await r.json();
  return json.choices?.[0]?.message?.content ?? '';
}

export async function callClaude(
  messages: ChatMsg[],
  opts: { maxTokens?: number; model?: string } = {},
): Promise<string> {
  const key = Deno.env.get('ANTHROPIC_API_KEY');
  if (!key) throw new Error('ANTHROPIC_API_KEY not set');
  const system = messages.find((m) => m.role === 'system')?.content;
  const conv = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({ role: m.role, content: m.content }));
  const r = await fetch(ANTHROPIC_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: opts.model ?? 'claude-sonnet-4-20250514',
      max_tokens: opts.maxTokens ?? 1024,
      system,
      messages: conv,
    }),
  });
  if (!r.ok) {
    const text = await r.text();
    throw new Error(`Claude ${r.status}: ${text}`);
  }
  const json = await r.json();
  return json.content?.[0]?.text ?? '';
}

// Claude often wraps JSON in ```json fences despite instructions; strip them so
// downstream JSON.parse succeeds. Groq's json_object mode returns clean JSON, so
// this is a harmless no-op there.
function stripJsonFences(text: string): string {
  const t = text.trim();
  const fenced = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : t;
}

// Claude has no strict JSON mode; when jsonMode is set, inject a JSON-only
// instruction into (or prepend) the system message.
function augmentForJson(messages: ChatMsg[]): ChatMsg[] {
  const note = 'IMPORTANT: Respond with a single valid JSON object only, no prose, no markdown fences.';
  return messages.some((m) => m.role === 'system')
    ? messages.map((m) => (m.role === 'system' ? { ...m, content: `${m.content}\n\n${note}` } : m))
    : ([{ role: 'system' as const, content: note }, ...messages] as ChatMsg[]);
}

export async function chatWithFallback(
  messages: ChatMsg[],
  opts: {
    jsonMode?: boolean;
    maxTokens?: number;
    model?: string;
    temperature?: number;
    // Prefer Claude first (e.g. meal generation, where coherence matters and a
    // capable model was verified at 10/10). Groq stays as the cheap fallback.
    preferClaude?: boolean;
    claudeModel?: string;
  } = {},
): Promise<string> {
  const clean = (text: string): string => (opts.jsonMode ? stripJsonFences(text) : text);
  const runClaude = async () =>
    clean(
      await callClaude(opts.jsonMode ? augmentForJson(messages) : messages, {
        maxTokens: opts.maxTokens,
        model: opts.claudeModel ?? opts.model,
      }),
    );

  if (opts.preferClaude) {
    try {
      return await runClaude();
    } catch (e) {
      console.warn('[llm] Claude failed, falling back to Groq:', e instanceof Error ? e.message : String(e));
      return clean(await callGroq(messages, opts));
    }
  }

  try {
    return clean(await callGroq(messages, opts));
  } catch (e) {
    console.warn('[llm] Groq failed, falling back to Claude:', e instanceof Error ? e.message : String(e));
    return await runClaude();
  }
}
