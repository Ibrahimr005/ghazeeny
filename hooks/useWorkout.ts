import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/services/supabase';
import { useAuth } from './useAuth';
import { repSchemeFor } from '@/utils/workoutSplit';
import type { SessionExerciseTemplate, SessionTemplate } from '@/utils/workoutSession';

// Default plan for the MVP tracking flow: a 4-day Upper/Lower split. The day
// rotates by how many sessions the user has already logged, so "Start Today's
// Workout" always opens the next day in the cycle.
const DEFAULT_DAYS_PER_WEEK = 4;
const EXERCISES_PER_SESSION = 5;

interface ExerciseRow {
  id: string;
  name: string;
  muscle_group: string | null;
}
interface DayRow {
  id: string;
  label: string;
  day_number: number;
  muscle_groups: string[];
}

export interface TodayWorkout {
  splitName: string;
  dayLabel: string;
  dayId: string;
  template: SessionTemplate;
}

export interface LogSetInput {
  sessionId: string;
  exerciseId: string;
  setNumber: number;
  weightKg: number;
  reps: number;
}

export function useWorkout() {
  const { user } = useAuth();
  const [today, setToday] = useState<TodayWorkout | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data: split } = await supabase
        .from('workout_splits')
        .select('id,name')
        .eq('days_per_week', DEFAULT_DAYS_PER_WEEK)
        .limit(1)
        .maybeSingle();
      if (!split) {
        setError('Workout plans are not set up yet.');
        setLoading(false);
        return;
      }

      const { data: days } = await supabase
        .from('workout_days')
        .select('id,label,day_number,muscle_groups')
        .eq('split_id', split.id)
        .order('day_number');
      const dayList = (days ?? []) as DayRow[];
      if (dayList.length === 0) {
        setError('No workout days found.');
        setLoading(false);
        return;
      }

      const { count: sessionCount } = await supabase
        .from('workout_sessions')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id);
      const day = dayList[(sessionCount ?? 0) % dayList.length];

      const groups = day.muscle_groups.length ? day.muscle_groups : ['chest'];
      const { data: exRows } = await supabase
        .from('exercises')
        .select('id,name,muscle_group')
        .in('muscle_group', groups);

      const scheme = repSchemeFor('hypertrophy');
      const exercises: SessionExerciseTemplate[] = ((exRows ?? []) as ExerciseRow[])
        .slice(0, EXERCISES_PER_SESSION)
        .map((e) => ({
          exerciseId: e.id,
          name: e.name,
          targetSets: scheme.setsMin,
          muscleGroup: e.muscle_group ?? 'general',
          repScheme: scheme,
        }));

      setToday({
        splitName: split.name,
        dayLabel: day.label,
        dayId: day.id,
        template: { dayLabel: day.label, exercises },
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load workout.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const start = useCallback(
    async (dayId: string | null): Promise<string | null> => {
      if (!user) return null;
      const { data, error: insErr } = await supabase
        .from('workout_sessions')
        .insert({ user_id: user.id, split_day_id: dayId })
        .select('id')
        .single();
      if (insErr) throw insErr;
      return data.id;
    },
    [user],
  );

  const logSet = useCallback(
    async (input: LogSetInput): Promise<void> => {
      if (!user) throw new Error('Not authenticated');
      const { error: insErr } = await supabase.from('session_sets').insert({
        session_id: input.sessionId,
        user_id: user.id,
        exercise_id: input.exerciseId,
        set_number: input.setNumber,
        weight_kg: input.weightKg,
        reps: input.reps,
      });
      if (insErr) throw insErr;
    },
    [user],
  );

  const finish = useCallback(async (sessionId: string): Promise<void> => {
    await supabase
      .from('workout_sessions')
      .update({ ended_at: new Date().toISOString() })
      .eq('id', sessionId);
  }, []);

  return { today, loading, error, start, logSet, finish, refresh: load };
}
