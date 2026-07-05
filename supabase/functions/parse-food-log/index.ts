// deno-lint-ignore-file no-explicit-any
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getServiceClient, getUserFromRequest } from '../_shared/auth.ts';
import { chatWithFallback } from '../_shared/llm.ts';
import { enforceRateLimit } from '../_shared/rateLimit.ts';

const MAX_DESCRIPTION_LENGTH = 1000;

const FOOD_DB = `فول مدمس طبق وسط: 300
ساندويتش فول: 220
ساندويتش طعمية: 250
طعمية حبة: 55
كشري طبق وسط: 450
كشري طبق كبير: 650
مكرونة بصلصة: 350
طبق رز أبيض: 250
عيش بلدي رغيف: 130
نص فرخة مشوية: 350
ربع فرخة: 175
صدر فرخ مشوي وسط: 250
لحمة مشوية وسط: 375
كفتة مشوية وسط: 420
سمك مشوي وسط: 400
سمك مقلي وسط: 560
شاورما فراخ: 400
شاورما لحمة: 500
برجر: 500
بطاطس محمرة: 300
بيضة مسلوقة: 80
بيضة مقلية: 110
جبنة قريش قطعة: 70
جبنة رومي شريحة: 110
زبادي كوب: 100
لبن كوب: 150
ملوخية كوب: 60
بامية بلحمة: 300
محشي حبة: 70
شوربة عدس: 180
سلطة بلدي: 50
عصير قصب كوب: 240
عصير فاكهة كوب: 180
مشروب غازي علبة: 140
شاي بسكر: 40
قهوة بسكر: 30
موزة: 90
تفاحة: 80
برتقالة: 60
بطيخ شريحة: 90
مكسرات حفنة: 170
كنافة قطعة: 400
بسبوسة قطعة: 300
بقلاوة قطعة: 230`;

const SYSTEM = `You log what an Egyptian person says they ate. Calorie reference, one food per line (calories):
${FOOD_DB}

RULES:
- The description may contain SEVERAL items (e.g. "طبق كشري وكوباية عصير قصب"). Add up ALL of them into ONE total — never report just one item.
- Respect portion words: صغير/وسط/كبير, نص/ربع, كوب/كوباية, ساندويتش, طبق, حبة, شريحة. Multiply by the count if a number is given (e.g. "3 حبات طعمية").
- If a food is not in the reference, estimate it realistically from similar Egyptian foods — never undercount. A normal full meal is 400-900 cal.
- meal_name: briefly name what they ate in Arabic (e.g. "كشري وعصير قصب").

Output ONLY valid JSON: { "meal_name": "...", "calories": N, "protein": N, "carbs": N, "fat": N, "meal_time": "breakfast"|"lunch"|"dinner"|"snack" }.`;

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
      // Low temperature → consistent, accurate calorie estimates (default temp
      // gave wildly varying numbers run-to-run for the same meal).
      { jsonMode: true, maxTokens: 300, temperature: 0.1 },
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
