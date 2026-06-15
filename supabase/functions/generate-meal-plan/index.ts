// deno-lint-ignore-file no-explicit-any
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getServiceClient, getUserFromRequest } from '../_shared/auth.ts';
import { chatWithFallback } from '../_shared/llm.ts';
import { enforceRateLimit } from '../_shared/rateLimit.ts';

const SYSTEM = `You generate 7-day Egyptian meal plans. CRITICAL: only Egyptian foods (فول، طعمية، كشري، فراخ مشوية، لحمة، سمك، ملوخية، أرز، خبز بلدي، بيض، جبنة بيضا، زبادي، سلطة بلدي، مكسرات، فاكهة موسمية). Never use imported/expensive foods like avocado, quinoa, salmon, granola, smoothie bowls, almond milk, chia seeds.

Output ONLY valid JSON in this exact shape:
{
  "week": "YYYY-Www",
  "daily_calories": NUMBER,
  "days": [
    {
      "day": "Sunday",
      "day_arabic": "الأحد",
      "meals": {
        "breakfast": { "name_ar": "...", "name_en": "...", "calories": N, "protein": N, "carbs": N, "fat": N, "portion": "e.g. طبق متوسط (300g) or 2 بيضة مع 2 تست", "notes": "..." },
        "lunch": { ... },
        "dinner": { ... },
        "snack": { ... }
      },
      "total_calories": N
    }
  ]
}

Days must be exactly: Sunday, Monday, Tuesday, Wednesday, Thursday, Friday, Saturday — in that order. Arabic names primary, English transliteration secondary. Notes in Arabic with practical hints.`;

function isoWeek(d = new Date()): string {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNum = Math.ceil(
    (((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7,
  );
  return `${date.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const user = await getUserFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const checkinId: string | undefined = body?.checkinId;
    const svc = getServiceClient();

    const limited = await enforceRateLimit(svc, user.id, 'generate-meal-plan');
    if (limited) return limited;

    const [{ data: profile }, { data: memory }, { data: latestCheckin }] = await Promise.all([
      svc.from('profiles').select('*').eq('user_id', user.id).maybeSingle(),
      svc.from('user_memory').select('*').eq('user_id', user.id).maybeSingle(),
      svc
        .from('weekly_checkins')
        .select('*')
        .eq('user_id', user.id)
        .order('checkin_date', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    if (!profile) return jsonResponse({ error: 'profile not found' }, 404);

    const userMsg = `Generate a 7-day Egyptian meal plan for me.
- Daily target: ${profile.daily_calorie_target} kcal
- Goal: ${profile.goal}
- Health conditions: ${(profile.health_conditions ?? []).join(', ') || 'none'}
- Foods I love: ${(memory?.loved_foods ?? []).join(', ') || 'no preference yet'}
- Foods I avoid: ${(memory?.hated_foods ?? []).join(', ') || 'none'}
- Latest weight: ${latestCheckin?.weight_kg ?? profile.weight_kg} kg
Produce a varied, realistic Egyptian week. Each day's total_calories should land within ±10% of the daily target.`;

    const text = await chatWithFallback(
      [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: userMsg },
      ],
      { jsonMode: true, maxTokens: 4000 },
    );

    let plan: any;
    try {
      plan = JSON.parse(text);
    } catch {
      return jsonResponse(
        { error: 'AI returned invalid JSON', raw: text.slice(0, 200) },
        502,
      );
    }
    if (!plan.week) plan.week = isoWeek();
    if (typeof plan.daily_calories !== 'number')
      plan.daily_calories = profile.daily_calorie_target;

    await svc
      .from('meal_plans')
      .update({ is_current: false })
      .eq('user_id', user.id)
      .eq('is_current', true);

    const today = new Date();
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());

    const { data: inserted, error: insErr } = await svc
      .from('meal_plans')
      .insert({
        user_id: user.id,
        checkin_id: checkinId ?? null,
        week_start_date: weekStart.toISOString().slice(0, 10),
        plan_json: plan,
        is_current: true,
      })
      .select('id')
      .single();

    if (insErr) throw insErr;

    return jsonResponse({ plan, planId: inserted.id });
  } catch (e) {
    console.error('[generate-meal-plan]', e);
    return jsonResponse({ error: 'An unexpected error occurred. Please try again.' }, 500);
  }
});
