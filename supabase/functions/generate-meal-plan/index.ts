// deno-lint-ignore-file no-explicit-any
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getServiceClient, getUserFromRequest } from '../_shared/auth.ts';
import { chatWithFallback } from '../_shared/llm.ts';
import { enforceRateLimit } from '../_shared/rateLimit.ts';
import { scaleMealPlanToTarget } from '../_shared/mealScaler.ts';

const SYSTEM = `You generate realistic 7-day Egyptian meal plans for everyday people.

Before you output ANY meal, silently gate it: "Would a real Egyptian person sit down and eat exactly this, in one sitting?" If the answer is no, discard it and build a different meal. Only meals that pass this gate may appear.

HARD RULES — follow ALL of them:
1) CUISINE GROUNDING — Use ONLY common, affordable Egyptian foods: فول، طعمية، كشري، عيش بلدي، أرز، مكرونة، فراخ، لحمة، كفتة، سمك، بيض، جبنة بيضا/قريش، زبادي، لبن، ملوخية، بامية، فاصوليا، عدس، محشي، سلطة بلدي، طماطم، خيار، فاكهة موسمية (موز، تفاح، برتقان، بطيخ)، مكسرات. Traditional dishes are the backbone (فول، كشري، ملوخية بالفراخ، حواوشي، كفتة، صيادية، محشي). NEVER use imported/odd foods (avocado, quinoa, salmon, granola, smoothie bowls, almond milk, chia seeds) and NEVER invent weird combos (e.g. NOT "فتة بالجبنة الرومي").
2) CULINARY COHERENCE — Every meal must be a REAL, balanced plate a normal Egyptian actually eats — generally protein + carb + vegetables. NEVER a single lonely ingredient for a main meal (not just cheese, not just bread, not just yogurt).
3) MEAL TIMING — Breakfast = breakfast foods (فول، بيض، جبنة، عيش، فطير، بليلة). Lunch = the main hot meal (فراخ/لحمة/سمك + أرز/مكرونة + خضار). Dinner = lighter than lunch but still a real plate. Snack = snack-appropriate (زبادي، فاكهة، مكسرات، سندويتش صغير) — never a full main course.
4) BRANDED SPECIFICITY — For any PACKAGED item, name a specific real Egyptian brand, not a generic word. Use زبادي جهينة / المراعي (not just "زبادي"), جبنة دومتي / المراعي، لبن جهينة / بيتي، عصير جهينة، تونة السويسي، حلاوة المصرية. Fresh/cooked whole foods (فول، فراخ، أرز، خضار) don't need a brand.
5) PORTION REALISM — Every meal's "portion" MUST state concrete amounts in grams or counts so the calories are unambiguous, e.g. "عيش بلدي رغيف (60g) + فول 200g + بيضة + جبنة قريش 30g". A bare "طبق متوسط" is NOT acceptable. No absurd portions (8g of rice is not a serving; a plate of rice is 120–200g).
6) MACRO ACCURACY — For EACH day, the four meals (breakfast, lunch, dinner, snack) MUST add up to within ±5% of the user's daily calorie target. Make per-meal calories/protein/carbs/fat honest for the stated grams.

Output ONLY valid JSON in this exact shape:
{
  "week": "YYYY-Www",
  "daily_calories": NUMBER,
  "days": [
    {
      "day": "Sunday",
      "day_arabic": "الأحد",
      "meals": {
        "breakfast": { "name_ar": "...", "name_en": "...", "calories": N, "protein": N, "carbs": N, "fat": N, "portion": "عيش بلدي رغيف (60g) + فول 200g + بيضة مسلوقة", "notes": "..." },
        "lunch": { ... },
        "dinner": { ... },
        "snack": { ... }
      },
      "total_calories": N
    }
  ]
}

Days must be exactly: Sunday, Monday, Tuesday, Wednesday, Thursday, Friday, Saturday — in that order. Arabic names primary, English transliteration secondary. Notes short and practical in Arabic.

Example of ONE well-built day for a 2000 kcal target (match this balance and level of detail):
- breakfast ~500: فول 200g + بيضة مسلوقة + عيش بلدي رغيف (60g) + جبنة قريش 30g + طماطم وخيار
- lunch ~700: صدر فراخ مشوي 150g + أرز أبيض 150g + خضار سوتيه + سلطة بلدي
- dinner ~600: سمك مشوي 200g + بطاطس مشوية 150g + سلطة خضرا
- snack ~200: زبادي كوب + موزة
(day total ≈ 2000)`;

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

    // A client may pass a checkinId to link the plan to a check-in. Never trust
    // it blindly — confirm it belongs to this user before using it as an FK.
    if (checkinId) {
      const { data: ownCheckin } = await svc
        .from('weekly_checkins')
        .select('id')
        .eq('id', checkinId)
        .eq('user_id', user.id)
        .maybeSingle();
      if (!ownCheckin) return jsonResponse({ error: 'checkin not found' }, 404);
    }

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

    const target: number = profile.daily_calorie_target;
    const MEAL_TIMES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;

    const baseUserMsg = `Generate a 7-day Egyptian meal plan for me.
- Daily calorie target: ${target} kcal — EACH day's four meals MUST sum to within ±10% of this.
- Goal: ${profile.goal}
- Health conditions: ${(profile.health_conditions ?? []).join(', ') || 'none'}
- Foods I love: ${(memory?.loved_foods ?? []).join(', ') || 'no preference yet'}
- Foods I avoid: ${(memory?.hated_foods ?? []).join(', ') || 'none'}
- Latest weight: ${latestCheckin?.weight_kg ?? profile.weight_kg} kg
Every meal must be a realistic, balanced Egyptian plate with concrete gram/count portions.`;

    const generatePlan = async (corrective?: string): Promise<any> => {
      const userMsg = corrective
        ? `${baseUserMsg}\n\nYour previous attempt had these problems. FIX every one of them:\n${corrective}`
        : baseUserMsg;
      const text = await chatWithFallback(
        [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: userMsg },
        ],
        // Claude Haiku 4.5 primary: verified 10/10 meal coherence (see DECISIONS.md
        // D7). Groq stays as the cheap fallback if Claude is unavailable.
        { jsonMode: true, maxTokens: 8000, preferClaude: true, claudeModel: 'claude-haiku-4-5-20251001' },
      );
      return JSON.parse(text);
    };

    const sumDay = (d: any): number =>
      MEAL_TIMES.reduce((s, mt) => s + (d?.meals?.[mt]?.calories ?? 0), 0);

    // Force the user's real target and make each day's total honest (= sum of
    // its meals), so the plan can never display a target the meals don't meet.
    const normalize = (p: any): any => {
      p.daily_calories = target;
      if (!p.week) p.week = isoWeek();
      if (Array.isArray(p.days)) {
        p.days = p.days.map((d: any) => ({ ...d, total_calories: sumDay(d) }));
      }
      return p;
    };

    const validate = (p: any): string[] => {
      const issues: string[] = [];
      const lo = target * 0.95;
      const hi = target * 1.05;
      for (const d of p.days ?? []) {
        const t = sumDay(d);
        if (t < lo || t > hi) {
          issues.push(
            `${d.day}: meals sum to ${t} kcal but must be ${Math.round(lo)}-${Math.round(hi)} kcal.`,
          );
        }
        for (const mt of MEAL_TIMES) {
          const portion = d?.meals?.[mt]?.portion ?? '';
          if (!/\d/.test(portion)) {
            issues.push(`${d.day} ${mt}: portion needs concrete grams/counts (got "${portion}").`);
          }
        }
      }
      return issues;
    };

    let plan: any;
    try {
      plan = normalize(await generatePlan());
    } catch {
      return jsonResponse({ error: 'AI returned invalid JSON' }, 502);
    }

    // Up to 3 corrective retries if the plan is off-target or under-detailed.
    // Keep the best attempt seen (fewest issues); stop early once clean.
    let issues = validate(plan);
    const MAX_RETRIES = 3;
    for (let attempt = 0; attempt < MAX_RETRIES && issues.length > 0; attempt++) {
      try {
        const retry = normalize(await generatePlan(issues.slice(0, 12).join('\n')));
        const retryIssues = validate(retry);
        if (retryIssues.length < issues.length) {
          plan = retry;
          issues = retryIssues;
        }
      } catch {
        // Keep the best attempt so far if a retry fails to parse.
      }
    }
    if (issues.length > 0) {
      console.warn('[generate-meal-plan] plan still imperfect after retries:', issues.slice(0, 8));
    }

    // Deterministic safety net: guarantee every day lands within ±5% of target,
    // scaling per-meal calories/macros + portion grams. Removes reliance on LLM
    // numeric precision (see DECISIONS.md D7).
    plan = scaleMealPlanToTarget(plan, target);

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
