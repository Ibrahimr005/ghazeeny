// deno-lint-ignore-file no-explicit-any
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getServiceClient, getUserFromRequest } from '../_shared/auth.ts';
import { chatWithFallback } from '../_shared/llm.ts';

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
    const svc = getServiceClient();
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

    await svc.from('food_logs').insert({
      user_id: user.id,
      meal_description: description,
      meal_name: parsed.meal_name,
      calories: parsed.calories,
      protein: parsed.protein,
      carbs: parsed.carbs,
      fat: parsed.fat,
      meal_time: parsed.meal_time,
    });

    return jsonResponse(parsed);
  } catch (e) {
    return jsonResponse(
      { error: e instanceof Error ? e.message : String(e) },
      500,
    );
  }
});
