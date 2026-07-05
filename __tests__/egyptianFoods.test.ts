import { buildFoodPromptList, EGYPTIAN_FOODS } from '@/utils/egyptianFoods';

describe('EGYPTIAN_FOODS', () => {
  test('every food has positive calories and both names', () => {
    for (const f of EGYPTIAN_FOODS) {
      expect(f.calories).toBeGreaterThan(0);
      expect(f.name_ar.length).toBeGreaterThan(0);
      expect(f.name_en.length).toBeGreaterThan(0);
      expect(f.unit.length).toBeGreaterThan(0);
    }
  });

  test('includes staple Egyptian dishes', () => {
    const names = EGYPTIAN_FOODS.map((f) => f.name_en.toLowerCase());
    expect(names).toContain('koshari');
    expect(names).toContain('falafel');
  });
});

describe('buildFoodPromptList', () => {
  test('lists one line per food with calories', () => {
    const lines = buildFoodPromptList().split('\n');
    expect(lines).toHaveLength(EGYPTIAN_FOODS.length);
    expect(lines[0]).toMatch(/cal\//);
  });
});