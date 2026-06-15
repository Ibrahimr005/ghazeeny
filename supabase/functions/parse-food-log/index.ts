// deno-lint-ignore-file no-explicit-any
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getServiceClient, getUserFromRequest } from '../_shared/auth.ts';
import { chatWithFallback } from '../_shared/llm.ts';
import { enforceRateLimit } from '../_shared/rateLimit.ts';

const MAX_DESCRIPTION_LENGTH = 1000;

const FOOD_DB = `فول مدمس: 150 cal/100g
طعمية (فلافل): 55 cal/piece
كشري (bowl): 400 cal
خبزة بلدي: 130 cal/piece
أرز أبيض: 130 cal/100g
فراخة كاملة مشوية: 700 cal
نص فراخة: 350 cal
ربع فراخة: 175 cal
بيضة مسلوقة: 80 cal
جبنة بيضا: 70 cal/piece
زبادي: 100 cal/cup
لبن: 150 cal/cup
ملوخية: 60 cal/cup
شوربة عدس: 180 cal/bowl
سلطة خضرا: 50 cal/bowl
موزة: 90 cal
تفاحة: 80 cal
برتقالة: 60 cal
مكسرات مشكلة: 170 cal/30g`;

const SYSTEM = `You parse Egyptian meal descriptions into structured nutrition. Use this calorie reference:
${FOOD_DB}

Output ONLY valid JSON: { "meal_name": "...", "calories": N, "protein": N, "carbs": N, "fat": N, "meal_time": "breakfast"|"lunch"|"dinner"|"snack" }. Estimate sensibly from the reference.`;

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const user = await getUserFromRequest(req);
    const { description } = await req.json();
    if (typeof description !== 'string' || !description.trim()) {
      return jsonResponse({ error: 'description required' }, 400);
    }
    if (description.length > MAX_DESCRIPTION_LENGTH) {
      return jsonResponse(
        { error: `description too long (max ${MAX_DESCRIPTION_LENGTH} characters)` },
        400,
      );
    }
    const svc = getServiceClient();

    const limited = await enforceRateLimit(svc, user.id, 'parse-food-log');
    if (limited) return limited;
    const text = await chatWithFallback(
      [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: description },
      ],
      { jsonMode: true, maxTokens: 300 },
    );

    let parsed: any;
    try {
      parsed = JSON.parse(text);
    } catch {
      return jsonResponse({ error: 'AI returned invalid JSON' }, 502);
    }

    const VALID_MEAL_TIMES = ['breakfast', 'lunch', 'dinner', 'snack'];
    const calories = Math.max(0, Math.min(Number(parsed.calories) || 0, 5000));
    const protein  = Math.max(0, Math.min(Number(parsed.protein)  || 0, 500));
    const carbs    = Math.max(0, Math.min(Number(parsed.carbs)    || 0, 500));
    const fat      = Math.max(0, Math.min(Number(parsed.fat)      || 0, 300));
    const meal_time = VALID_MEAL_TIMES.includes(parsed.meal_time) ? parsed.meal_time : 'snack';
    const meal_name = typeof parsed.meal_name === 'string' ? parsed.meal_name.slice(0, 200) : 'Unknown meal';

    await svc.from('food_logs').insert({
      user_id: user.id,
      meal_description: description,
      meal_name,
      calories,
      protein,
      carbs,
      fat,
      meal_time,
    });

    return jsonResponse({ meal_name, calories, protein, carbs, fat, meal_time });
  } catch (e) {
    console.error('[parse-food-log]', e);
    return jsonResponse({ error: 'An unexpected error occurred. Please try again.' }, 500);
  }
});
