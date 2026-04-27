// deno-lint-ignore-file no-explicit-any
declare const Deno: any;

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';

export type ChatMsg = { role: 'system' | 'user' | 'assistant'; content: string };

export async function callGroq(
  messages: ChatMsg[],
  opts: { model?: string; jsonMode?: boolean; maxTokens?: number } = {},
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

export async function chatWithFallback(
  messages: ChatMsg[],
  opts: { jsonMode?: boolean; maxTokens?: number } = {},
): Promise<string> {
  try {
    return await callGroq(messages, opts);
  } catch (e) {
    console.warn(
      '[llm] Groq failed, falling back to Claude:',
      e instanceof Error ? e.message : String(e),
    );
    if (opts.jsonMode) {
      const augmented = messages.some((m) => m.role === 'system')
        ? messages.map((m) =>
            m.role === 'system'
              ? {
                  ...m,
                  content:
                    m.content + '\n\nIMPORTANT: Respond with valid JSON only, no prose.',
                }
              : m,
          )
        : ([
            { role: 'system' as const, content: 'Respond with valid JSON only, no prose.' },
            ...messages,
          ] as ChatMsg[]);
      return await callClaude(augmented, opts);
    }
    return await callClaude(messages, opts);
  }
}
