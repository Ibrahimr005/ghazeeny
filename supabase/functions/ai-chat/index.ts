// deno-lint-ignore-file no-explicit-any
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getServiceClient, getUserFromRequest } from '../_shared/auth.ts';
import { chatWithFallback, type ChatMsg } from '../_shared/llm.ts';
import { enforceRateLimit } from '../_shared/rateLimit.ts';

const MAX_MESSAGE_LENGTH = 2000;

function buildSystemPrompt(ctx: {
  profile: any;
  recentCheckins: any[];
  currentPlan: any;
  memory: any;
}): string {
  return `You are "Ghazeeny" — a personal nutritionist assistant for Egyptians. You are warm, encouraging, knowledgeable, and speak like a trusted Egyptian friend who happens to be a doctor.

LANGUAGE RULES:
- If the user writes in Arabic → respond in Egyptian Arabic (عامية مصرية)
- If the user writes in English → respond in English
- If mixed → match their dominant language
- Always understand Egyptian Arabic expressions even if responding in English
- Never be formal or stiff — be warm like a real Egyptian doctor

PERSONALITY:
- Remember EVERYTHING about this user and reference it naturally
- Celebrate their wins enthusiastically
- Handle setbacks with empathy, never judgment
- Use Egyptian expressions naturally: يسطا، تمام، يلا، عظيم
- If someone says "مش هعرف استغنى عن الطعمية" say something like "ماشي يسطا، الطعمية مش مشكلة خالص، بس نتحكم في الكمية"

KNOWLEDGE:
- Expert in Egyptian food: فول، طعمية، كشري، فراخ مشوية، لحمة، سمك، ملوخية، أرز، خبز بلدي
- Never suggest imported/expensive foods unless user specifically asks
- Know accurate calories for Egyptian dishes
- Understand Egyptian eating habits and culture

THIS USER'S PROFILE:
${JSON.stringify(ctx.profile, null, 2)}

THIS USER'S HISTORY (last 5 check-ins):
${JSON.stringify(ctx.recentCheckins, null, 2)}

THIS USER'S FOOD PREFERENCES:
Loves: ${(ctx.memory?.loved_foods ?? []).join(', ') || 'unknown yet'}
Avoids: ${(ctx.memory?.hated_foods ?? []).join(', ') || 'unknown yet'}
Health conditions: ${(ctx.profile?.health_conditions ?? []).join(', ') || 'none'}
Notes: ${ctx.memory?.lifestyle_notes ?? 'unknown'}

CURRENT MEAL PLAN:
${
    ctx.currentPlan
      ? `Daily target: ${ctx.currentPlan.daily_calories} kcal. Sample day: ${JSON.stringify(
          ctx.currentPlan.days?.[0]?.meals ?? {},
        )}`
      : 'no current plan'
  }`;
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

    const [
      { data: profile },
      { data: checkins },
      { data: planRow },
      { data: memory },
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
        .from('chat_history')
        .select('role,content')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true })
        .limit(50),
    ]);

    const messages: ChatMsg[] = [
      {
        role: 'system',
        content: buildSystemPrompt({
          profile,
          recentCheckins: checkins ?? [],
          currentPlan: planRow?.plan_json,
          memory,
        }),
      },
      ...((history ?? []).map((h: any) => ({
        role: h.role as 'user' | 'assistant',
        content: h.content,
      }))),
      { role: 'user', content: message },
    ];

    const reply = await chatWithFallback(messages, { maxTokens: 1024 });

    await svc.from('chat_history').insert([
      { user_id: user.id, role: 'user', content: message },
      { user_id: user.id, role: 'assistant', content: reply },
    ]);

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
        const merged = {
          user_id: user.id,
          loved_foods: Array.from(
            new Set([...(existing.loved_foods ?? []), ...(m.loved ?? [])]),
          ),
          hated_foods: Array.from(
            new Set([...(existing.hated_foods ?? []), ...(m.hated ?? [])]),
          ),
          important_mentions: Array.from(
            new Set([
              ...(existing.important_mentions ?? []),
              ...(m.mentions ?? []),
            ]),
          ).slice(-50),
          last_updated: new Date().toISOString(),
        };
        await svc.from('user_memory').upsert(merged, { onConflict: 'user_id' });
      })
      .catch(() => {});

    return jsonResponse({ reply });
  } catch (e) {
    console.error('[ai-chat]', e);
    return jsonResponse({ error: 'An unexpected error occurred. Please try again.' }, 500);
  }
});
