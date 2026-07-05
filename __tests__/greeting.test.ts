import { rotatingMotivation, timeBasedGreeting } from '@/utils/greeting';

describe('timeBasedGreeting', () => {
  const at = (h: number) => {
    const d = new Date('2026-06-17T00:00:00');
    d.setHours(h);
    return d;
  };

  test('morning before noon', () => {
    expect(timeBasedGreeting(at(8)).en).toBe('Good morning');
  });

  test('afternoon between 12 and 17', () => {
    expect(timeBasedGreeting(at(14)).en).toBe('Good afternoon');
  });

  test('evening between 17 and 21', () => {
    expect(timeBasedGreeting(at(19)).en).toBe('Good evening');
  });

  test('night after 21', () => {
    expect(timeBasedGreeting(at(23)).en).toBe('Good night');
  });

  test('always returns an Arabic greeting too', () => {
    expect(timeBasedGreeting(at(10)).ar.length).toBeGreaterThan(0);
  });
});

describe('rotatingMotivation', () => {
  test('is deterministic for a given seed', () => {
    expect(rotatingMotivation(3)).toEqual(rotatingMotivation(3));
  });

  test('wraps around the list with the modulo seed', () => {
    expect(rotatingMotivation(0)).toEqual(rotatingMotivation(5));
  });

  test('returns both languages', () => {
    const m = rotatingMotivation(1);
    expect(m.en.length).toBeGreaterThan(0);
    expect(m.ar.length).toBeGreaterThan(0);
  });
});