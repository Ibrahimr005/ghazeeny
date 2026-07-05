import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { Colors, Radius, Spacing, Type } from '@/constants/colors';
import { Screen } from '@/components/Screen';
import { Card } from '@/components/Card';
import { WeightChart } from '@/components/WeightChart';
import { EmptyState } from '@/components/EmptyState';
import { supabase } from '@/services/supabase';
import { useAuth } from '@/hooks/useAuth';

interface SetRow {
  exercise_id: string;
  weight_kg: number | null;
  reps: number | null;
  completed_at: string;
}
interface ExerciseMeta {
  name: string;
  muscle_group: string;
}

const estOneRm = (weight: number, reps: number): number => weight * (1 + reps / 30);
const dayKey = (iso: string): string => iso.slice(0, 10);

export default function WorkoutProgressScreen() {
  const { user } = useAuth();
  const [sets, setSets] = useState<SetRow[]>([]);
  const [exMeta, setExMeta] = useState<Record<string, ExerciseMeta>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [{ data: setRows }, { data: exRows }] = await Promise.all([
      supabase
        .from('session_sets')
        .select('exercise_id,weight_kg,reps,completed_at')
        .eq('user_id', user.id)
        .order('completed_at', { ascending: true })
        .limit(500),
      supabase.from('exercises').select('id,name,muscle_group'),
    ]);
    const meta: Record<string, ExerciseMeta> = {};
    for (const e of (exRows ?? []) as { id: string; name: string; muscle_group: string | null }[]) {
      meta[e.id] = { name: e.name, muscle_group: e.muscle_group ?? 'general' };
    }
    setExMeta(meta);
    const rows = (setRows ?? []) as SetRow[];
    setSets(rows);
    const first = rows.find((r) => r.weight_kg != null);
    setSelected((prev) => prev ?? first?.exercise_id ?? null);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  // Exercises that have logged weight, for the picker.
  const exerciseOptions = useMemo(() => {
    const ids = new Set(sets.filter((s) => s.weight_kg != null).map((s) => s.exercise_id));
    return [...ids].map((id) => ({ id, name: exMeta[id]?.name ?? 'Exercise' }));
  }, [sets, exMeta]);

  // Per-day best est-1RM for the selected exercise → line chart.
  const series = useMemo(() => {
    if (!selected) return { values: [] as number[], labels: [] as string[] };
    const byDay = new Map<string, number>();
    for (const s of sets) {
      if (s.exercise_id !== selected || s.weight_kg == null || s.reps == null) continue;
      const k = dayKey(s.completed_at);
      byDay.set(k, Math.max(byDay.get(k) ?? 0, estOneRm(s.weight_kg, s.reps)));
    }
    const days = [...byDay.keys()].sort();
    return {
      values: days.map((d) => Math.round(byDay.get(d) ?? 0)),
      labels: days.map((d) => d.slice(5)), // MM-DD
    };
  }, [sets, selected]);

  // Weekly volume (last 7 days) per muscle group.
  const weeklyVolume = useMemo(() => {
    const cutoff = dayKey(new Date(Date.now() - 7 * 86400000).toISOString());
    const vol: Record<string, number> = {};
    for (const s of sets) {
      if (s.weight_kg == null || s.reps == null || dayKey(s.completed_at) < cutoff) continue;
      const g = exMeta[s.exercise_id]?.muscle_group ?? 'general';
      vol[g] = (vol[g] ?? 0) + s.weight_kg * s.reps;
    }
    return Object.entries(vol).sort((a, b) => b[1] - a[1]);
  }, [sets, exMeta]);

  // Distinct workout days in the last 14 days → calendar dots.
  const activeDays = useMemo(() => {
    const set = new Set(sets.map((s) => dayKey(s.completed_at)));
    return Array.from({ length: 14 }, (_, i) => {
      const d = dayKey(new Date(Date.now() - (13 - i) * 86400000).toISOString());
      return { day: d.slice(8), active: set.has(d) };
    });
  }, [sets]);

  const maxVol = weeklyVolume.length ? weeklyVolume[0][1] : 1;

  if (loading) {
    return (
      <Screen>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      </Screen>
    );
  }

  if (sets.length === 0) {
    return (
      <Screen>
        <EmptyState
          iconName="barbell-outline"
          title="No workouts yet"
          subtitle="Log your first session and your strength progress will show up here."
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <Text style={{ ...Type.h1, color: Colors.ink, paddingVertical: Spacing.base }}>Progress</Text>

        {/* Per-exercise strength over time */}
        <Card style={{ marginBottom: Spacing.base }}>
          <Text style={{ ...Type.h3, color: Colors.ink, marginBottom: Spacing.sm }}>Strength over time</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.md }}>
            <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
              {exerciseOptions.map((o) => {
                const active = o.id === selected;
                return (
                  <Pressable
                    key={o.id}
                    onPress={() => setSelected(o.id)}
                    accessibilityRole="button"
                    style={{
                      paddingHorizontal: Spacing.base,
                      paddingVertical: Spacing.sm,
                      borderRadius: Radius.full,
                      backgroundColor: active ? Colors.primary : Colors.background,
                      borderWidth: 1,
                      borderColor: active ? Colors.primary : Colors.line,
                    }}
                  >
                    <Text style={{ ...Type.caption, color: active ? '#FFFFFF' : Colors.inkSecondary }}>{o.name}</Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
          <WeightChart values={series.values} labels={series.labels} unit="kg" />
        </Card>

        {/* Weekly volume by muscle group */}
        <Card style={{ marginBottom: Spacing.base }}>
          <Text style={{ ...Type.h3, color: Colors.ink, marginBottom: Spacing.base }}>This week's volume</Text>
          {weeklyVolume.length === 0 ? (
            <Text style={{ ...Type.small, color: Colors.inkSecondary }}>No sets logged in the last 7 days.</Text>
          ) : (
            weeklyVolume.map(([group, v]) => (
              <View key={group} style={{ marginBottom: Spacing.md }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                  <Text style={{ ...Type.small, color: Colors.inkSecondary, textTransform: 'capitalize' }}>{group}</Text>
                  <Text style={{ ...Type.caption, color: Colors.inkTertiary }}>{Math.round(v).toLocaleString()} kg</Text>
                </View>
                <View style={{ height: 8, borderRadius: 4, backgroundColor: Colors.line, overflow: 'hidden' }}>
                  <View style={{ height: 8, borderRadius: 4, backgroundColor: Colors.primary, width: `${(v / maxVol) * 100}%` }} />
                </View>
              </View>
            ))
          )}
        </Card>

        {/* 14-day calendar */}
        <Card>
          <Text style={{ ...Type.h3, color: Colors.ink, marginBottom: Spacing.base }}>Last 14 days</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {activeDays.map((d, i) => (
              <View key={i} style={{ alignItems: 'center', gap: 6 }}>
                <View
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 6,
                    backgroundColor: d.active ? Colors.primary : Colors.line,
                  }}
                />
                <Text style={{ fontSize: 10, color: Colors.inkTertiary }}>{d.day}</Text>
              </View>
            ))}
          </View>
        </Card>
      </ScrollView>
    </Screen>
  );
}
