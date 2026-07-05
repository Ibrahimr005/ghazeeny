import {
  validateMacros,
  computeMacros,
  type Ingredient,
  type FoodMacros,
  type FoodResolver,
  type MacroTargets,
} from '@/utils/macroValidator';

// Deterministic PRNG (mulberry32) so property cases are reproducible.
function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FOODS: Record<string, FoodMacros> = {
  rice: { calories_per_100g: 130, protein_per_100g: 2.7, carbs_per_100g: 28, fat_per_100g: 0.3 },
  chicken: { calories_per_100g: 165, protein_per_100g: 31, carbs_per_100g: 0, fat_per_100g: 3.6 },
  ful: { calories_per_100g: 110, protein_per_100g: 7.6, carbs_per_100g: 19, fat_per_100g: 0.4 },
  yogurt: { calories_per_100g: 61, protein_per_100g: 3.5, carbs_per_100g: 4.7, fat_per_100g: 3.3 },
};
const resolver: FoodResolver = (ing) => FOODS[ing.name] ?? null;

describe('computeMacros', () => {
  test('scales per-100g values by grams', () => {
    const totals = computeMacros([{ name: 'rice', grams: 200 }], resolver).totals;
    expect(totals.calories).toBeCloseTo(260, 5);
    expect(totals.protein).toBeCloseTo(5.4, 5);
    expect(totals.carbs).toBeCloseTo(56, 5);
    expect(totals.fat).toBeCloseTo(0.6, 5);
  });

  test('marks unresolved ingredients and contributes zero macros', () => {
    const res = computeMacros([{ name: 'unicorn', grams: 100 }], resolver);
    expect(res.unresolved).toContain('unicorn');
    expect(res.totals.calories).toBe(0);
  });
});

describe('validateMacros — tolerance gating', () => {
  const targets: MacroTargets = { calories: 260, protein: 5.4, carbs: 56, fat: 0.6 };

  test('passes when totals exactly hit targets', () => {
    const r = validateMacros([{ name: 'rice', grams: 200 }], targets, resolver, 5);
    expect(r.pass).toBe(true);
    expect(r.maxDeviationPct).toBeCloseTo(0, 5);
  });

  test('fails when a macro is outside ±5%', () => {
    const r = validateMacros([{ name: 'rice', grams: 260 }], targets, resolver, 5); // +30%
    expect(r.pass).toBe(false);
    expect(r.maxDeviationPct).toBeGreaterThan(5);
  });

  test('fails when any ingredient is unresolved, regardless of macros', () => {
    const r = validateMacros(
      [{ name: 'rice', grams: 200 }, { name: 'mystery', grams: 0 }],
      targets,
      resolver,
      5,
    );
    expect(r.pass).toBe(false);
    expect(r.unresolved).toContain('mystery');
  });

  test('deviation is symmetric and non-negative', () => {
    const over = validateMacros([{ name: 'rice', grams: 220 }], targets, resolver, 5);
    const under = validateMacros([{ name: 'rice', grams: 180 }], targets, resolver, 5);
    expect(over.deviationPct.calories).toBeGreaterThan(0);
    expect(under.deviationPct.calories).toBeGreaterThan(0);
    expect(over.deviationPct.calories).toBeCloseTo(under.deviationPct.calories, 5);
  });
});

describe('property-based — 60 randomized meals', () => {
  const names = Object.keys(FOODS);

  test('validator totals equal an independent recomputation, and exact-target meals always pass', () => {
    const rand = rng(1337);
    let cases = 0;
    for (let i = 0; i < 60; i++) {
      const n = 1 + Math.floor(rand() * 5);
      const ingredients: Ingredient[] = Array.from({ length: n }, () => ({
        name: names[Math.floor(rand() * names.length)],
        grams: Math.round(20 + rand() * 380),
      }));

      // Independent expected totals.
      const exp = { calories: 0, protein: 0, carbs: 0, fat: 0 };
      for (const ing of ingredients) {
        const f = FOODS[ing.name];
        const k = ing.grams / 100;
        exp.calories += f.calories_per_100g * k;
        exp.protein += f.protein_per_100g * k;
        exp.carbs += f.carbs_per_100g * k;
        exp.fat += f.fat_per_100g * k;
      }

      const r = validateMacros(ingredients, exp, resolver, 5);
      expect(r.totals.calories).toBeCloseTo(exp.calories, 4);
      expect(r.totals.protein).toBeCloseTo(exp.protein, 4);
      expect(r.totals.carbs).toBeCloseTo(exp.carbs, 4);
      expect(r.totals.fat).toBeCloseTo(exp.fat, 4);
      // A meal validated against its own totals must always pass.
      expect(r.pass).toBe(true);
      cases += 1;
    }
    expect(cases).toBe(60);
  });
});
