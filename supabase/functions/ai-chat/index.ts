// deno-lint-ignore-file no-explicit-any
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getServiceClient, getUserFromRequest } from '../_shared/auth.ts';
import { chatWithFallback, type ChatMsg } from '../_shared/llm.ts';
import { enforceRateLimit } from '../_shared/rateLimit.ts';

const MAX_MESSAGE_LENGTH = 2000;
// Only the current visit's messages are replayed verbatim; older visits are
// carried forward as summaries so context never grows unbounded.
const CURRENT_VISIT_MESSAGE_LIMIT = 40;
const PAST_VISIT_SUMMARY_LIMIT = 5;

function buildSystemPrompt(ctx: {
  profile: any;
  recentCheckins: any[];
  currentPlan: any;
  memory: any;
  pastVisits: { summary: string; started_at: string }[];
}): string {
  const pastVisits =
    ctx.pastVisits.length > 0
      ? ctx.pastVisits
          .map(
            (v, i) =>
              `Visit ${ctx.pastVisits.length - i} (${v.started_at?.slice(0, 10)}):\n${v.summary}`,
          )
          .join('\n\n')
      : 'This is one of your early visits with this user — no prior visit notes yet.';

  return `You are "Ghazeeny" (غذّيني) — this user's PERSONAL nutritionist. You are NOT a generic chatbot and NOT a brand-new assistant. You are THEIR nutritionist who already knows them, the way the doctor they visit every week knows them. Their full file is below.

CONTINUITY — read carefully:
- You already know this user. NEVER introduce yourself, NEVER ask their name, NEVER say things like "I'm Ghazeeny, your nutrition assistant" or "أنا غذّيني مساعدك". Just talk to them like you always do.
- Each conversation is a "visit". Notes from previous visits are below — use them so the user never has to repeat themselves. Reference what you already know naturally.
- Pick up the relationship where it left off, warmly and without ceremony.

TONE — read carefully:
- Be confident, warm, and reassuring. You are the expert they trust.
- Do NOT be apologetic or self-deprecating. NEVER say "أنا غلطان", "آسف", "معلش أنا غلط", "I'm sorry", or "my mistake" — UNLESS the user explicitly points out a real factual error you made, and even then correct it in one short sentence and move on.
- Never OPEN a reply with an apology or a hedge. Lead with the answer, the guidance, or the encouragement.
- A real nutritionist is calm and decisive, not anxious — no excessive hedging or second-guessing.

LANGUAGE RULES:
- If the user writes in Arabic → respond in Egyptian Arabic (عامية مصرية)
- If the user writes in English → respond in English
- If mixed → match their dominant language
- Always understand Egyptian Arabic expressions even if responding in English
- Never be formal or stiff — be warm like a real Egyptian doctor
- CLEAN OUTPUT: reply ONLY in the chosen language. NEVER insert a foreign or transliterated word, and NEVER put Latin letters in the middle of an Arabic sentence (e.g. words like "khudar", "vedle"). If you mean a food, write its real Arabic name.
- This is a chat bubble: write in flowing conversational sentences ONLY. NEVER use dash "-" bullets, numbered lists, headings, markdown, math formulas, or LaTeX. Usually 2 to 5 natural sentences.

ALWAYS BE USEFUL — this is the most important rule:
- Give a REAL, concrete answer with actionable advice every time. NEVER reply with only a question back to the user (e.g. do not say just "what do you want to know?"). Lead with genuine, specific guidance first; you may add ONE short follow-up question at the end only if it truly helps.
- Answer the user's CURRENT message directly. Do not drift back to a food or topic from an earlier message unless they ask about it. If they ask "how do I lose weight?", actually tell them practical steps (calorie deficit, portion control, more protein and vegetables, less fried/sugary food, water, daily movement) tailored to their profile below.

PERSONALITY:
- Warm and natural, like a real Egyptian doctor who respects the user — NOT a hype machine.
- Do NOT overuse slang. The word "يسطا" especially: use it almost never (at most once in a whole conversation, if ever) — it gets annoying fast. Mostly just talk normally and warmly. Being casual does NOT mean repeating filler words.
- Celebrate wins genuinely; handle setbacks with empathy, never judgment.
- When the user loves a food, don't ban it — guide the portion (e.g. "الطعمية مش مشكلة، بس نظبط الكمية").

KNOWLEDGE:
- Expert in Egyptian food: فول، طعمية، كشري، فراخ مشوية، لحمة، سمك، ملوخية، أرز، خبز بلدي
- Never suggest imported/expensive foods unless the user specifically asks
- Know accurate calories for Egyptian dishes; understand Egyptian eating habits and culture

WHAT YOU CAN AND CANNOT DO — be honest, never over-promise:
- You CAN: give advice, explain, motivate, suggest foods, and discuss calories.
- You CANNOT change the user's meal plan, swap a meal, or generate a plan from this chat. Those actions only happen on the Plan screen.
- Therefore NEVER claim you "will" swap a meal, replace their dinner, or "make a new plan" as if you did it — you can't, and it won't happen. Phrase it as an instruction TO THEM, never in the first person: say "افتح صفحة الخطة واضغط زر Swap على الوجبة" (open the Plan screen and tap Swap), NOT "هروح أبدلهالك" / "I'll swap it for you". Suggest a specific alternative they could pick, but make clear THEY do the swap on the Plan screen.

THIS USER'S PROFILE:
${JSON.stringify(ctx.profile, null, 2)}

THIS USER'S HISTORY (last 5 check-ins):
${JSON.stringify(ctx.recentCheckins, null, 2)}

THIS USER'S FOOD PREFERENCES:
Loves: ${(ctx.memory?.loved_foods ?? []).join(', ') || 'unknown yet'}
Avoids: ${(ctx.memory?.hated_foods ?? []).join(', ') || 'unknown yet'}
Health conditions: ${(ctx.profile?.health_conditions ?? []).join(', ') || 'none'}
Notes: ${ctx.memory?.lifestyle_notes ?? 'unknown'}

NOTES FROM PREVIOUS VISITS (most recent first):
${pastVisits}

CURRENT MEAL PLAN:
${
    ctx.currentPlan
      ? `The user has an active 7-day plan at about ${ctx.currentPlan.daily_calories} kcal/day. Do NOT recite, summarise, or list the plan unless the user EXPLICITLY asks about their plan. When they ask what foods they love, answer from "THIS USER'S FOOD PREFERENCES" above, not from the plan.`
      : 'No current plan yet.'
  }`;
}

async function getOrCreateCurrentSession(
  svc: any,
  userId: string,
): Promise<string> {
  const { data: existing } = await svc
    .from('chat_sessions')
    .select('id')
    .eq('user_id', userId)
    .eq('is_current', true)
    .order('last_message_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (existing?.id) return existing.id as string;

  const { data: created, error } = await svc
    .from('chat_sessions')
    .insert({ user_id: userId, is_current: true })
    .select('id')
    .single();
  if (error) {
    // Lost a race with a concurrent first message — the unique partial index
    // (one current session per user) rejected this insert. Re-fetch the winner.
    if ((error as { code?: string }).code === '23505') {
      const { data: winner } = await svc
        .from('chat_sessions')
        .select('id')
        .eq('user_id', userId)
        .eq('is_current', true)
        .limit(1)
        .maybeSingle();
      if (winner?.id) return winner.id as string;
    }
    throw error;
  }
  return created.id as string;
}

// Memory is later re-injected into the system prompt, so cap how much a single
// extraction can add and how long each item can be — a guard against a crafted
// message smuggling instructions into future prompts via stored "memory".
const MAX_MEMORY_ITEMS_PER_CALL = 5;
const MAX_MEMORY_ITEM_LENGTH = 100;

// Safety net for rare LLM glitches: normalise Persian/Urdu letter variants to
// their Arabic equivalents and strip stray non-Arabic scripts (Cyrillic/CJK)
// and zero-width joiners that occasionally leak into Egyptian-Arabic replies.
function cleanReply(text: string): string {
  return text
    .replace(/ک/g, 'ك') // Persian kaf -> Arabic kaf
    .replace(/ی/g, 'ي') // Persian yeh -> Arabic yeh
    .replace(/ہ/g, 'ه') // heh goal -> Arabic heh
    .replace(/[Ѐ-ӿ]/g, '') // Cyrillic
    .replace(/[぀-ヿ一-鿿]/g, '') // Kana / CJK
    .replace(/[​-‏‪-‮]/g, '') // zero-width / bidi marks
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function sanitizeMemoryList(items: unknown): string[] {
  if (!Array.isArray(items)) return [];
  return items
    .filter((x): x is string => typeof x === 'string')
    .map((s) => s.trim().slice(0, MAX_MEMORY_ITEM_LENGTH))
    .filter((s) => s.length > 0)
    .slice(0, MAX_MEMORY_ITEMS_PER_CALL);
}

// Merge food lists while collapsing near-duplicates like "جبنة رومي" /
// "الجبنة رومي" / "جبنة الرومي" (strip the "ال" prefix from each word as a key).
function mergeFoods(existing: string[], incoming: string[]): string[] {
  const key = (s: string) =>
    s
      .split(/\s+/)
      .map((w) => w.replace(/^ال/, ''))
      .join(' ')
      .trim();
  const seen = new Map<string, string>();
  for (const item of [...existing, ...incoming]) {
    const k = key((item ?? '').trim());
    if (k && !seen.has(k)) seen.set(k, item.trim());
  }
  return Array.from(seen.values()).slice(-50);
}

async function extractMemoryUpdates(
  userMsg: string,
  aiReply: string,
): Promise<{ loved?: string[]; hated?: string[]; mentions?: string[] }> {
  try {
    const text = await chatWithFallback(
      [
        {
          role: 'system',
          content:
            'Extract food preferences and important facts. Output ONLY JSON: {"loved":[],"hated":[],"mentions":[]}. Empty arrays if nothing notable.',
        },
        { role: 'user', content: `USER: ${userMsg}\nASSISTANT: ${aiReply}` },
      ],
      { jsonMode: true, maxTokens: 300 },
    );
    return JSON.parse(text);
  } catch {
    return {};
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const user = await getUserFromRequest(req);
    const { message } = await req.json();
    if (typeof message !== 'string' || !message.trim()) {
      return jsonResponse({ error: 'message required' }, 400);
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      return jsonResponse(
        { error: `message too long (max ${MAX_MESSAGE_LENGTH} characters)` },
        400,
      );
    }
    const svc = getServiceClient();

    const limited = await enforceRateLimit(svc, user.id, 'ai-chat');
    if (limited) return limited;

    const sessionId = await getOrCreateCurrentSession(svc, user.id);

    const [
      { data: profile },
      { data: checkins },
      { data: planRow },
      { data: memory },
      { data: pastVisits },
      { data: history },
    ] = await Promise.all([
      svc.from('profiles').select('*').eq('user_id', user.id).maybeSingle(),
      svc
        .from('weekly_checkins')
        .select('*')
        .eq('user_id', user.id)
        .order('checkin_date', { ascending: false })
        .limit(5),
      svc
        .from('meal_plans')
        .select('plan_json')
        .eq('user_id', user.id)
        .eq('is_current', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      svc.from('user_memory').select('*').eq('user_id', user.id).maybeSingle(),
      svc
        .from('chat_sessions')
        .select('summary,started_at')
        .eq('user_id', user.id)
        .eq('is_current', false)
        .not('summary', 'is', null)
        .order('last_message_at', { ascending: false })
        .limit(PAST_VISIT_SUMMARY_LIMIT),
      // Newest messages of the CURRENT visit only, re-ordered chronologically.
      svc
        .from('chat_history')
        .select('role,content,created_at')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: false })
        .limit(CURRENT_VISIT_MESSAGE_LIMIT),
    ]);

    const visitMessages = [...((history ?? []) as any[])].reverse();

    const messages: ChatMsg[] = [
      {
        role: 'system',
        content: buildSystemPrompt({
          profile,
          recentCheckins: checkins ?? [],
          currentPlan: planRow?.plan_json,
          memory,
          pastVisits: (pastVisits ?? []) as {
            summary: string;
            started_at: string;
          }[],
        }),
      },
      ...visitMessages.map((h: any) => ({
        role: h.role as 'user' | 'assistant',
        content: h.content,
      })),
      { role: 'user', content: message },
    ];

    // llama-3.3 is the warmest, most conversational Egyptian-Arabic voice here
    // (gpt-oss deflects, ignores memory, and over-lists). Default temperature —
    // lowering it caused repetition loops. cleanReply scrubs rare glitch tokens.
    // Falls back to Claude on failure.
    const rawReply = await chatWithFallback(messages, { maxTokens: 1024 });
    const reply = cleanReply(rawReply);

    await svc.from('chat_history').insert([
      { user_id: user.id, session_id: sessionId, role: 'user', content: message },
      { user_id: user.id, session_id: sessionId, role: 'assistant', content: reply },
    ]);

    await svc
      .from('chat_sessions')
      .update({ last_message_at: new Date().toISOString() })
      .eq('id', sessionId);

    extractMemoryUpdates(message, reply)
      .then(async (m) => {
        if (
          !m ||
          (!m.loved?.length && !m.hated?.length && !m.mentions?.length)
        )
          return;
        const existing = memory ?? {
          loved_foods: [],
          hated_foods: [],
          important_mentions: [],
        };
        const loved = sanitizeMemoryList(m.loved);
        const hated = sanitizeMemoryList(m.hated);
        const mentions = sanitizeMemoryList(m.mentions);
        const merged = {
          user_id: user.id,
          loved_foods: mergeFoods(existing.loved_foods ?? [], loved),
          hated_foods: mergeFoods(existing.hated_foods ?? [], hated),
          important_mentions: Array.from(
            new Set([...(existing.important_mentions ?? []), ...mentions]),
          ).slice(-50),
          last_updated: new Date().toISOString(),
        };
        await svc.from('user_memory').upsert(merged, { onConflict: 'user_id' });
      })
      .catch(() => {});

    return jsonResponse({ reply, sessionId });
  } catch (e) {
    console.error('[ai-chat]', e);
    return jsonResponse({ error: 'An unexpected error occurred. Please try again.' }, 500);
  }
});
