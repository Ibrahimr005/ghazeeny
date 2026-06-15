import { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Chip } from '@/components/Chip';
import { Input } from '@/components/Input';
import { PaywallModal } from '@/components/PaywallModal';
import { Screen } from '@/components/Screen';
import { Colors } from '@/constants/colors';
import { CONTACT_EMAIL, MEDICAL_DISCLAIMER_SHORT } from '@/constants/legal';
import { signOut, useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useProgress } from '@/hooks/useProgress';
import { deleteAccount } from '@/services/api';
import { supabase } from '@/services/supabase';
import { useSubscription } from '@/hooks/useSubscription';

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
  const router = useRouter();
  const { profile, upsertProfile } = useProfile();
  const { checkins } = useProgress();
  const { user } = useAuth();
  const [newLove, setNewLove] = useState('');
  const [newHate, setNewHate] = useState('');
  const [memory, setMemory] = useState<FoodMemory>({ loved_foods: [], hated_foods: [] });
  const [deleting, setDeleting] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const { isPro, planName } = useSubscription();

  const confirmDelete = () => {
    Alert.alert(
      'Delete account?',
      'This permanently deletes your account and all your data — profile, check-ins, meal plans, food logs, and chat history. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => void handleDelete() },
      ],
    );
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await deleteAccount();
      await signOut();
    } catch (e) {
      Alert.alert(
        'Could not delete account',
        e instanceof Error ? e.message : 'Please try again in a moment.',
      );
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    let alive = true;
    supabase
      .from('user_memory')
      .select('loved_foods,hated_foods')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!alive) return;
        if (error || !data) return;
        setMemory({ loved_foods: data.loved_foods ?? [], hated_foods: data.hated_foods ?? [] });
      });
    return () => { alive = false; };
  }, [user]);

  const saveMemory = async (next: FoodMemory) => {
    if (!user) return;
    const previous = memory;
    setMemory(next);
    const { error } = await supabase.from('user_memory').upsert(
      { user_id: user.id, ...next, last_updated: new Date().toISOString() },
      { onConflict: 'user_id' },
    );
    if (error) {
      setMemory(previous);
      Alert.alert('Could not save', 'Your food preferences could not be saved. Please try again.');
    }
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
      <PaywallModal visible={showPaywall} onClose={() => setShowPaywall(false)} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, marginBottom: 16 }}>
          <Text style={{ fontSize: 28, fontWeight: '700', color: Colors.ink }}>Me</Text>
          <Pressable
            onPress={() => setShowPaywall(true)}
            accessibilityRole="button"
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 99,
              backgroundColor: isPro ? Colors.accentLight : Colors.primary,
            }}
          >
            <Ionicons name={isPro ? 'star' : 'star-outline'} size={14} color={isPro ? Colors.accent : '#FFFFFF'} />
            <Text style={{ fontSize: 12, fontWeight: '700', color: isPro ? Colors.accent : '#FFFFFF' }}>
              {planName}
            </Text>
          </Pressable>
        </View>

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
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Ionicons name="heart" size={16} color={Colors.danger} />
            <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.ink }}>Foods I love</Text>
          </View>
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
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, marginBottom: 12 }}>
            <Ionicons name="close-circle" size={16} color={Colors.inkSecondary} />
            <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.ink }}>Foods I avoid</Text>
          </View>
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

        <Card style={{ marginBottom: 16 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.ink, marginBottom: 12 }}>
            About & Legal
          </Text>
          <Pressable
            onPress={() => router.push('/legal/privacy')}
            accessibilityRole="button"
          >
            <Row label="Privacy Policy" value="›" />
          </Pressable>
          <Pressable onPress={() => router.push('/legal/terms')} accessibilityRole="button">
            <Row label="Terms of Service" value="›" />
          </Pressable>
          <Pressable
            onPress={() => void Linking.openURL(`mailto:${CONTACT_EMAIL}`)}
            accessibilityRole="button"
          >
            <Row label="Contact support" value="›" />
          </Pressable>
          <Text
            style={{
              fontSize: 12,
              lineHeight: 18,
              color: Colors.inkTertiary,
              marginTop: 12,
            }}
          >
            {MEDICAL_DISCLAIMER_SHORT}
          </Text>
        </Card>

        <Pressable
          onPress={() => void signOut()}
          style={{ paddingVertical: 16, alignItems: 'center' }}
          accessibilityRole="button"
          accessibilityLabel="Logout"
        >
          <Text style={{ color: Colors.danger, fontWeight: '600' }}>Logout</Text>
        </Pressable>

        <Pressable
          onPress={confirmDelete}
          disabled={deleting}
          style={{ paddingVertical: 12, alignItems: 'center', marginBottom: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Delete account"
        >
          <Text style={{ color: Colors.inkTertiary, fontSize: 13 }}>
            {deleting ? 'Deleting…' : 'Delete account'}
          </Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}
