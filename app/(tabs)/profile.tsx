import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Chip } from '@/components/Chip';
import { Input } from '@/components/Input';
import { Screen } from '@/components/Screen';
import { Colors } from '@/constants/colors';
import { signOut, useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useProgress } from '@/hooks/useProgress';
import { supabase } from '@/services/supabase';

const HEALTH_OPTIONS = ['Diabetes', 'High BP', 'High Cholesterol'];

type FoodMemory = { loved_foods: string[]; hated_foods: string[] };

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.line }}>
      <Text style={{ color: Colors.inkSecondary, fontSize: 14 }}>{label}</Text>
      <Text style={{ color: Colors.ink, fontSize: 14, fontWeight: '600' }}>{value}</Text>
    </View>
  );
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function Profile() {
  const { profile, upsertProfile } = useProfile();
  const { checkins } = useProgress();
  const { user } = useAuth();
  const [newLove, setNewLove] = useState('');
  const [newHate, setNewHate] = useState('');
  const [memory, setMemory] = useState<FoodMemory>({ loved_foods: [], hated_foods: [] });

  useEffect(() => {
    if (!user) return;
    let alive = true;
    supabase
      .from('user_memory')
      .select('loved_foods,hated_foods')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!alive) return;
        if (data) {
          setMemory({ loved_foods: data.loved_foods ?? [], hated_foods: data.hated_foods ?? [] });
        }
      });
    return () => { alive = false; };
  }, [user]);

  const saveMemory = async (next: FoodMemory) => {
    if (!user) return;
    setMemory(next);
    await supabase.from('user_memory').upsert(
      { user_id: user.id, ...next, last_updated: new Date().toISOString() },
      { onConflict: 'user_id' },
    );
  };

  const toggleCondition = async (c: string) => {
    if (!profile) return;
    const has = profile.health_conditions.includes(c);
    const next = has ? profile.health_conditions.filter((x) => x !== c) : [...profile.health_conditions, c];
    await upsertProfile({ health_conditions: next });
  };

  const startWeight = checkins[0]?.weight_kg ?? profile?.weight_kg ?? 0;
  const currentWeight = checkins[checkins.length - 1]?.weight_kg ?? profile?.weight_kg ?? 0;
  const delta = currentWeight - startWeight;

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
        <Text style={{ fontSize: 28, fontWeight: '700', color: Colors.ink, paddingTop: 12, marginBottom: 16 }}>Me</Text>

        <Card style={{ marginBottom: 16 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.ink, marginBottom: 12 }}>My Info</Text>
          <Row label="Name" value={profile?.name ?? '—'} />
          <Row label="Age" value={profile?.age ? `${profile.age}` : '—'} />
          <Row label="Height" value={profile?.height_cm ? `${profile.height_cm} cm` : '—'} />
          <Row label="Goal" value={profile?.goal ? cap(profile.goal) : '—'} />
          <Row label="Activity" value={profile?.activity_level ? cap(profile.activity_level) : '—'} />
        </Card>

        <Card style={{ marginBottom: 16 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.ink, marginBottom: 12 }}>Health Conditions</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {HEALTH_OPTIONS.map((c) => (
              <Chip key={c} label={c} selected={profile?.health_conditions.includes(c) ?? false} onPress={() => toggleCondition(c)} />
            ))}
          </View>
        </Card>

        <Card style={{ marginBottom: 16 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.ink, marginBottom: 12 }}>Foods I love ❤️</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>
            {memory.loved_foods.map((f) => (
              <Chip key={f} label={f} selected onPress={() => saveMemory({ ...memory, loved_foods: memory.loved_foods.filter((x) => x !== f) })} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Input value={newLove} onChangeText={setNewLove} placeholder="Add a food" />
            </View>
            <Button title="Add" variant="secondary" onPress={() => {
              if (newLove.trim()) {
                void saveMemory({ ...memory, loved_foods: [...memory.loved_foods, newLove.trim()] });
                setNewLove('');
              }
            }} />
          </View>
          <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.ink, marginTop: 16, marginBottom: 12 }}>Foods I avoid 🚫</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>
            {memory.hated_foods.map((f) => (
              <Chip key={f} label={f} selected onPress={() => saveMemory({ ...memory, hated_foods: memory.hated_foods.filter((x) => x !== f) })} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Input value={newHate} onChangeText={setNewHate} placeholder="Add a food" />
            </View>
            <Button title="Add" variant="secondary" onPress={() => {
              if (newHate.trim()) {
                void saveMemory({ ...memory, hated_foods: [...memory.hated_foods, newHate.trim()] });
                setNewHate('');
              }
            }} />
          </View>
        </Card>

        <Card style={{ marginBottom: 16 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.ink, marginBottom: 12 }}>My Stats</Text>
          <Row label="Starting weight" value={`${startWeight.toFixed(1)} kg`} />
          <Row label="Current weight" value={`${currentWeight.toFixed(1)} kg`} />
          <Row label={delta < 0 ? 'Lost' : 'Gained'} value={`${Math.abs(delta).toFixed(1)} kg`} />
          <Row label="Weeks active" value={`${checkins.length}`} />
        </Card>

        <Pressable
          onPress={() => void signOut()}
          style={{ paddingVertical: 16, alignItems: 'center' }}
          accessibilityRole="button"
          accessibilityLabel="Logout"
        >
          <Text style={{ color: Colors.danger, fontWeight: '600' }}>Logout</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}
