import { useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CheckInSheet } from '@/components/CheckInSheet';
import { EmptyState } from '@/components/EmptyState';
import { FadeIn } from '@/components/FadeIn';
import { Screen } from '@/components/Screen';
import { WeightChart } from '@/components/WeightChart';
import { Colors } from '@/constants/colors';
import { useMealPlan } from '@/hooks/useMealPlan';
import { useProfile } from '@/hooks/useProfile';
import { useProgress } from '@/hooks/useProgress';
import { aiChat } from '@/services/api';
import { supabase } from '@/services/supabase';
import { bmiCategory, calculateBMI } from '@/utils/nutrition';

export default function Progress() {
  const { profile } = useProfile();
  const { checkins, loading, submit, refresh } = useProgress();
  const { generate } = useMealPlan();
  const [sheetVisible, setSheetVisible] = useState(false);
  const [metric, setMetric] = useState<'weight' | 'waist'>('weight');

  const openSheet = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSheetVisible(true);
  };

  const handleSubmit = async (data: {
    weight_kg: number;
    waist_cm?: number;
    hips_cm?: number;
    arms_cm?: number;
    notes?: string;
  }) => {
    try {
      const checkin = await submit(data);
      try {
        const summary = `My new check-in: weight ${data.weight_kg}kg${data.waist_cm ? ', waist ' + data.waist_cm + 'cm' : ''}. ${data.notes ?? 'How am I doing?'}`;
        const { reply } = await aiChat(summary);
        await supabase.from('weekly_checkins').update({ ai_reaction: reply }).eq('id', checkin.id);
        await refresh();
      } catch {
        // AI reaction is non-critical — continue silently
      }
      void generate(checkin.id);
    } catch (e) {
      Alert.alert('Check-in failed', e instanceof Error ? e.message : 'Please try again.');
    }
  };

  const startWeight = profile?.weight_kg ?? checkins[0]?.weight_kg ?? 0;
  const currentWeight = checkins[checkins.length - 1]?.weight_kg ?? profile?.weight_kg ?? 0;
  const delta = startWeight ? currentWeight - startWeight : 0;
  const bmi = profile ? calculateBMI(currentWeight, profile.height_cm) : 0;
  const toGoal = profile ? Math.abs(currentWeight - profile.target_weight_kg) : 0;

  const values = checkins
    .map((c) => (metric === 'weight' ? c.weight_kg : c.waist_cm ?? 0))
    .filter((v) => v > 0);
  const labels = checkins.slice(-Math.min(checkins.length, 7)).map((c) => `W${c.week_number}`);

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refresh} tintColor={Colors.primary} />
        }
      >
        <FadeIn>
          <Text
            style={{
              fontSize: 28,
              fontWeight: '700',
              color: Colors.ink,
              paddingTop: 12,
              marginBottom: 16,
            }}
          >
            Progress
          </Text>

          <Card style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.ink, marginBottom: 12 }}>
              Log this week
            </Text>
            <Button title="Start Check-in" onPress={openSheet} />
          </Card>

          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
            {(['weight', 'waist'] as const).map((m) => (
              <Pressable
                key={m}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setMetric(m);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: metric === m }}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: 12,
                  backgroundColor: metric === m ? Colors.primary : Colors.surface,
                  borderWidth: 1,
                  borderColor: metric === m ? Colors.primary : Colors.line,
                  alignItems: 'center',
                }}
              >
                <Text
                  style={{
                    color: metric === m ? '#FFFFFF' : Colors.inkSecondary,
                    fontWeight: '600',
                    textTransform: 'capitalize',
                  }}
                >
                  {m}
                </Text>
              </Pressable>
            ))}
          </View>

          <Card style={{ marginBottom: 16 }}>
            <WeightChart
              values={values}
              labels={labels}
              unit={metric === 'weight' ? 'kg' : 'cm'}
              title={`${metric === 'weight' ? 'Weight' : 'Waist'} over time`}
            />
          </Card>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
            <Card padding={16} style={{ flex: 1, minWidth: '45%' }}>
              <Text style={{ color: Colors.inkSecondary, fontSize: 12, fontWeight: '600' }}>
                {delta < 0 ? 'Lost' : 'Gained'}
              </Text>
              <Text style={{ color: Colors.ink, fontSize: 22, fontWeight: '700', marginTop: 4 }}>
                {delta < 0 ? '↓' : '↑'} {Math.abs(delta).toFixed(1)} kg
              </Text>
              <Text style={{ color: Colors.inkTertiary, fontSize: 11, marginTop: 2 }}>
                since you started
              </Text>
            </Card>
            <Card padding={16} style={{ flex: 1, minWidth: '45%' }}>
              <Text style={{ color: Colors.inkSecondary, fontSize: 12, fontWeight: '600' }}>BMI</Text>
              <Text style={{ color: Colors.ink, fontSize: 22, fontWeight: '700', marginTop: 4 }}>
                {bmi.toFixed(1)}
              </Text>
              <Text style={{ color: Colors.inkTertiary, fontSize: 11, marginTop: 2 }}>
                {bmi > 0 ? bmiCategory(bmi) : '—'}
              </Text>
            </Card>
            <Card padding={16} style={{ flex: 1, minWidth: '45%' }}>
              <Text style={{ color: Colors.inkSecondary, fontSize: 12, fontWeight: '600' }}>
                To goal
              </Text>
              <Text style={{ color: Colors.ink, fontSize: 22, fontWeight: '700', marginTop: 4 }}>
                {toGoal.toFixed(1)} kg
              </Text>
            </Card>
            <Card padding={16} style={{ flex: 1, minWidth: '45%' }}>
              <Text style={{ color: Colors.inkSecondary, fontSize: 12, fontWeight: '600' }}>
                Active
              </Text>
              <Text style={{ color: Colors.ink, fontSize: 22, fontWeight: '700', marginTop: 4 }}>
                Week {checkins.length}
              </Text>
            </Card>
          </View>

          {checkins.length === 0 ? (
            <Card>
              <EmptyState
                iconName="bar-chart-outline"
                title="No check-ins yet"
                subtitle="Log your first weekly check-in to see your journey."
              />
            </Card>
          ) : (
            <View>
              <Text
                style={{ fontSize: 16, fontWeight: '700', color: Colors.ink, marginBottom: 8 }}
              >
                History
              </Text>
              {checkins
                .slice()
                .reverse()
                .map((c) => (
                  <Card key={c.id} style={{ marginBottom: 8 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ color: Colors.ink, fontWeight: '600' }}>
                        Week {c.week_number}
                      </Text>
                      <Text style={{ color: Colors.inkTertiary, fontSize: 12 }}>
                        {new Date(c.checkin_date).toLocaleDateString()}
                      </Text>
                    </View>
                    <Text style={{ color: Colors.inkSecondary, fontSize: 13, marginTop: 4 }}>
                      Weight {c.weight_kg}kg{c.waist_cm ? ` · waist ${c.waist_cm}cm` : ''}
                    </Text>
                    {c.ai_reaction ? (
                      <Text
                        style={{
                          fontFamily: 'Cairo_400Regular',
                          color: Colors.primaryDark,
                          fontSize: 13,
                          marginTop: 8,
                          textAlign: 'right',
                          writingDirection: 'rtl',
                        }}
                      >
                        {c.ai_reaction}
                      </Text>
                    ) : null}
                  </Card>
                ))}
            </View>
          )}
        </FadeIn>
      </ScrollView>

      <CheckInSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        onSubmit={handleSubmit}
      />
    </Screen>
  );
}
