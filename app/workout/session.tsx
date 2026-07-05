import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Screen } from '@/components/Screen';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Colors, Radius, Spacing, Type } from '@/constants/colors';
import { useWorkout } from '@/hooks/useWorkout';
import {
  addSet,
  currentExercise,
  isSessionComplete,
  logSet as advanceSet,
  skipExercise,
  startSession,
  suggestNextSet,
  type WorkoutSessionState,
} from '@/utils/workoutSession';

export default function WorkoutSessionScreen() {
  const router = useRouter();
  const { today, loading, start, logSet, finish } = useWorkout();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [state, setState] = useState<WorkoutSessionState | null>(null);
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [rest, setRest] = useState(0);
  const [saving, setSaving] = useState(false);
  const startedRef = useRef(false);

  // Kick off the DB session + local state once the template has loaded.
  useEffect(() => {
    if (startedRef.current || !today || loading) return;
    startedRef.current = true;
    (async () => {
      try {
        const id = await start(today.dayId);
        setSessionId(id);
      } catch {
        // Session row failed — still let the user run the workout locally.
      }
      setState(startSession(today.template, { startedAt: new Date().toISOString() }));
    })();
  }, [today, loading, start]);

  const exercise = state ? currentExercise(state) : null;

  // Prefill the inputs from the suggested next set whenever the exercise changes.
  useEffect(() => {
    if (!state) return;
    const s = suggestNextSet(state);
    setWeight(String(s.weightKg));
    setReps(String(s.reps));
  }, [state?.currentIndex, exercise?.loggedSets.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Rest countdown.
  useEffect(() => {
    if (rest <= 0) return;
    const t = setInterval(() => setRest((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(t);
  }, [rest]);

  const done = state ? isSessionComplete(state) : false;

  const handleDone = useCallback(async () => {
    if (!state || !exercise || saving) return;
    const w = Number(weight) || 0;
    const r = Number(reps) || 0;
    setSaving(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      if (sessionId) {
        await logSet({
          sessionId,
          exerciseId: exercise.exerciseId,
          setNumber: exercise.loggedSets.length + 1,
          weightKg: w,
          reps: r,
        });
      }
    } catch {
      // Keep the local advance even if the network write fails.
    }
    const next = advanceSet(state, { weightKg: w, reps: r });
    setState(next);
    setRest(exercise.repScheme.restSeconds);
    setSaving(false);
    if (isSessionComplete(next) && sessionId) void finish(sessionId);
  }, [state, exercise, weight, reps, sessionId, saving, logSet, finish]);

  const totalSets = useMemo(
    () => state?.exercises.reduce((s, e) => s + e.targetSets, 0) ?? 0,
    [state],
  );
  const loggedSets = useMemo(
    () => state?.exercises.reduce((s, e) => s + e.loggedSets.length, 0) ?? 0,
    [state],
  );

  if (loading || !state) {
    return (
      <Screen>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      </Screen>
    );
  }

  if (done) {
    return (
      <Screen>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.lg }}>
          <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="checkmark-done" size={44} color={Colors.primary} />
          </View>
          <Text style={{ ...Type.h1, color: Colors.ink }}>Workout complete!</Text>
          <Text style={{ ...Type.body, color: Colors.inkSecondary, textAlign: 'center' }}>
            You logged {loggedSets} sets across {state.exercises.length} exercises. Any personal records were saved automatically.
          </Text>
          <View style={{ width: '100%', gap: Spacing.sm, marginTop: Spacing.base }}>
            <Button title="View progress" onPress={() => router.replace('/workout/progress' as Href)} />
            <Button title="Done" variant="secondary" onPress={() => router.replace('/(tabs)')} />
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: Spacing.base }}>
          <Text style={{ ...Type.caption, color: Colors.inkTertiary, textTransform: 'uppercase' }}>
            {state.dayLabel}
          </Text>
          <Text style={{ ...Type.caption, color: Colors.inkTertiary }}>
            {loggedSets}/{totalSets} sets
          </Text>
        </View>

        {/* Progress bar */}
        <View style={{ height: 6, borderRadius: 3, backgroundColor: Colors.line, marginBottom: Spacing.xl, overflow: 'hidden' }}>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: Colors.primary, width: `${totalSets ? (loggedSets / totalSets) * 100 : 0}%` }} />
        </View>

        {/* Current exercise */}
        <Text style={{ ...Type.caption, color: Colors.primary, marginBottom: 4 }}>
          EXERCISE {state.currentIndex + 1} OF {state.exercises.length}
        </Text>
        <Text style={{ ...Type.display, color: Colors.ink, marginBottom: Spacing.xs }}>{exercise?.name}</Text>
        <Text style={{ ...Type.body, color: Colors.inkSecondary, marginBottom: Spacing.xl }}>
          Set {(exercise?.loggedSets.length ?? 0) + 1} of {exercise?.targetSets} · target {exercise?.repScheme.repsMin}–{exercise?.repScheme.repsMax} reps
        </Text>

        {/* Weight + reps inputs */}
        <Card style={{ marginBottom: Spacing.base }}>
          <View style={{ flexDirection: 'row', gap: Spacing.base }}>
            <NumberField label="Weight (kg)" value={weight} onChange={setWeight} />
            <NumberField label="Reps" value={reps} onChange={setReps} />
          </View>
        </Card>

        {/* Rest timer */}
        {rest > 0 && (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, marginBottom: Spacing.base }}>
            <Ionicons name="timer-outline" size={18} color={Colors.accent} />
            <Text style={{ ...Type.bodyStrong, color: Colors.accent }}>Rest {rest}s</Text>
          </View>
        )}

        {/* Primary action: ✓ Done (one tap logs the pre-filled set) */}
        <Button title={saving ? 'Saving…' : '✓ Done'} onPress={handleDone} loading={saving} />

        {/* Secondary swipe-equivalent actions */}
        <View style={{ flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Button title="Add set" variant="secondary" onPress={() => setState(addSet(state))} />
          </View>
          <View style={{ flex: 1 }}>
            <Button title="Skip exercise" variant="secondary" onPress={() => setState(skipExercise(state))} />
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ ...Type.caption, color: Colors.inkTertiary, marginBottom: 6 }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType="numeric"
        accessibilityLabel={label}
        style={{
          ...Type.h2,
          color: Colors.ink,
          backgroundColor: Colors.background,
          borderRadius: Radius.md,
          borderWidth: 1,
          borderColor: Colors.line,
          paddingHorizontal: Spacing.base,
          paddingVertical: Spacing.md,
        }}
      />
    </View>
  );
}
