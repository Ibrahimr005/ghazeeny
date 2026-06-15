// deno-lint-ignore-file no-explicit-any
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getServiceClient, getUserFromRequest } from '../_shared/auth.ts';
import { chatWithFallback } from '../_shared/llm.ts';
import { enforceRateLimit } from '../_shared/rateLimit.ts';

const SYSTEM = `Suggest a single replacement Egyptian meal. Output ONLY valid JSON: { "name_ar": "...", "name_en": "...", "calories": N, "protein": N, "carbs": N, "fat": N, "notes": "..." }. Keep calories within ±15% of the original. Use only Egyptian foods. Notes in Arabic.`;

const MEAL_TIMES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const user = await getUserFromRequest(req);
    const { planId, day, mealTime, reason } = await req.json();
    if (!planId || !day || !mealTime) {
      return jsonResponse({ error: 'planId, day, mealTime required' }, 400);
    }
    if (!MEAL_TIMES.includes(mealTime as typeof MEAL_TIMES[number])) {
      return jsonResponse({ error: 'invalid mealTime' }, 400);
    }
    const svc = getServiceClient();

    const limited = await enforceRateLimit(svc, user.id, 'swap-meal');
    if (limited) return limited;

    const { data: plan } = await svc
      .from('meal_plans')
      .select('*')
      .eq('id', planId)
      .eq('user_id', user.id)
      .single();
    if (!plan) return jsonResponse({ error: 'plan not found' }, 404);

    const original = plan.plan_json?.days?.find((d: any) => d.day === day)?.meals?.[mealTime];
    if (!original) return jsonResponse({ error: 'meal not found' }, 404);

    const userMsg = `Replace this Egyptian ${mealTime}: ${original.name_ar} (${original.calories} kcal). ${reason ? `Reason: ${reason}.` : ''} Suggest a different Egyptian alternative with similar calories.`;
    const text = await chatWithFallback(
      [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: userMsg },
      ],
      { jsonMode: true, maxTokens: 400 },
    );

    let newMeal: any;
    try {
      newMeal = JSON.parse(text);
    } catch {
      return jsonResponse({ error: 'AI returned invalid JSON' }, 502);
    }

    const updated = { ...plan.plan_json };
    updated.days = updated.days.map((d: any) =>
      d.day === day ? { ...d, meals: { ...d.meals, [mealTime]: newMeal } } : d,
    );
    updated.days = updated.days.map((d: any) => {
      if (d.day !== day) return d;
      const total = MEAL_TIMES.reduce(
        (s, mt) => s + (d.meals[mt]?.calories ?? 0),
        0,
      );
      return { ...d, total_calories: total };
    });

    await svc
      .from('meal_plans')
      .update({ plan_json: updated })
      .eq('id', planId)
      .eq('user_id', user.id);

    return jsonResponse({ plan: updated });
  } catch (e) {
    console.error('[swap-meal]', e);
    return jsonResponse({ error: 'An unexpected error occurred. Please try again.' }, 500);
  }
});
