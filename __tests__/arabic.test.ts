import { containsArabic, detectDirection, dominantLanguage } from '@/utils/arabic';

describe('containsArabic', () => {
  test('detects Arabic script', () => {
    expect(containsArabic('فول وطعمية')).toBe(true);
  });

  test('returns false for Latin-only text', () => {
    expect(containsArabic('hello there')).toBe(false);
  });

  test('detects Arabic in mixed text', () => {
    expect(containsArabic('I want كشري')).toBe(true);
  });
});

describe('dominantLanguage', () => {
  test('returns ar when Arabic letters dominate', () => {
    expect(dominantLanguage('عايز اكل ملوخية النهاردة')).toBe('ar');
  });

  test('returns en when Latin letters dominate', () => {
    expect(dominantLanguage('what should I eat today')).toBe('en');
  });
});

describe('detectDirection', () => {
  test('rtl for Arabic, ltr for English', () => {
    expect(detectDirection('طعمية')).toBe('rtl');
    expect(detectDirection('falafel')).toBe('ltr');
  });
});
