import {
  recommendSplit,
  repSchemeFor,
  SPLIT_NAME_BY_DAYS,
  type WorkoutGoal,
  type FitnessLevel,
} from '@/utils/workoutSplit';

describe('recommendSplit — day-count matrix', () => {
  const cases: Array<[number, string, number]> = [
    [2, 'Full Body ×2', 2],
    [3, 'Full Body A/B', 3],
    [4, 'Upper / Lower', 4],
    [5, 'Push / Pull / Legs / Upper / Lower', 5],
    [6, 'Push / Pull / Legs ×2', 6],
    [7, 'PPL ×2 + Active Recovery', 7],
  ];

  test.each(cases)('%i days → correct split name and day count', (days, name, dayCount) => {
    const plan = recommendSplit({ goal: 'hypertrophy', daysPerWeek: days, level: 'intermediate' });
    expect(plan.name).toBe(name);
    expect(plan.days).toHaveLength(dayCount);
    expect(plan.days.every((d) => d.muscleGroups.length > 0)).toBe(true);
    expect(plan.exercisesPerSession).toBeGreaterThanOrEqual(4);
    expect(plan.exercisesPerSession).toBeLessThanOrEqual(6);
  });

  test('clamps out-of-range day counts into [2,7]', () => {
    expect(recommendSplit({ goal: 'general', daysPerWeek: 1, level: 'beginner' }).daysPerWeek).toBe(2);
    expect(recommendSplit({ goal: 'general', daysPerWeek: 9, level: 'beginner' }).daysPerWeek).toBe(7);
  });

  test('7-day split includes an active-recovery day', () => {
    const plan = recommendSplit({ goal: 'hypertrophy', daysPerWeek: 7, level: 'advanced' });
    expect(plan.days.some((d) => d.label.toLowerCase().includes('recovery'))).toBe(true);
  });

  test('does not mutate shared template arrays across calls', () => {
    const a = recommendSplit({ goal: 'strength', daysPerWeek: 4, level: 'intermediate' });
    a.days[0].muscleGroups.push('MUTATED');
    const b = recommendSplit({ goal: 'strength', daysPerWeek: 4, level: 'intermediate' });
    expect(b.days[0].muscleGroups).not.toContain('MUTATED');
  });
});

describe('repSchemeFor — sets × reps per goal', () => {
  test('hypertrophy = 3–4 × 8–12', () => {
    const r = repSchemeFor('hypertrophy');
    expect([r.repsMin, r.repsMax]).toEqual([8, 12]);
    expect(r.setsMin).toBeGreaterThanOrEqual(3);
    expect(r.setsMax).toBeLessThanOrEqual(4);
  });

  test('strength = 4–5 × 3–6 with long rest', () => {
    const r = repSchemeFor('strength');
    expect([r.repsMin, r.repsMax]).toEqual([3, 6]);
    expect(r.setsMin).toBeGreaterThanOrEqual(4);
    expect(r.restSeconds).toBeGreaterThanOrEqual(120);
  });

  test('endurance = 3 × 15–20 with short rest', () => {
    const r = repSchemeFor('endurance');
    expect([r.repsMin, r.repsMax]).toEqual([15, 20]);
    expect(r.restSeconds).toBeLessThanOrEqual(60);
  });
});

describe('WORKOUT_SPLIT_MATRIX — all 90 combinations (5 goals × 6 days × 3 levels)', () => {
  const goals: WorkoutGoal[] = ['hypertrophy', 'strength', 'endurance', 'general', 'fat_loss'];
  const dayCounts = [2, 3, 4, 5, 6, 7];
  const levels: FitnessLevel[] = ['beginner', 'intermediate', 'advanced'];

  test('returns a valid, matrix-correct split for every combination', () => {
    let combos = 0;
    for (const goal of goals) {
      for (const days of dayCounts) {
        for (const level of levels) {
          const plan = recommendSplit({ goal, daysPerWeek: days, level });
          combos += 1;
          expect(plan.name).toBe(SPLIT_NAME_BY_DAYS[days]);
          expect(plan.days).toHaveLength(days);
          expect(plan.goal).toBe(goal);
          expect(plan.level).toBe(level);
          expect(plan.repScheme).toEqual(repSchemeFor(goal));
          expect(plan.progressionNote.length).toBeGreaterThan(0);
        }
      }
    }
    expect(combos).toBe(90);
  });
});
