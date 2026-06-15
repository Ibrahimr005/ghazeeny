import { useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { FadeIn } from '@/components/FadeIn';
import { MealPlanDay } from '@/components/MealPlanDay';
import { PaywallModal } from '@/components/PaywallModal';
import { Screen } from '@/components/Screen';
import { Colors } from '@/constants/colors';
import { useMealPlan } from '@/hooks/useMealPlan';
import { useSubscription } from '@/hooks/useSubscription';
import { swapMeal } from '@/services/api';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function Plan() {
  const { plan, pastPlans, loading, generating, refresh, generate } = useMealPlan();
  const [activeDay, setActiveDay] = useState(new Date().getDay());
  const [showPast, setShowPast] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const { isPro } = useSubscription();

  const dayName = DAYS[activeDay];
  const day = plan?.plan_json.days.find((d) => d.day === dayName);

  const handleSwap = async (mealTime: string) => {
    if (!plan || swapping) return;
    setSwapping(true);
    try {
      await swapMeal(plan.id, dayName, mealTime);
      await refresh();
    } catch (e) {
      Alert.alert('Swap failed', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setSwapping(false);
    }
  };

  const handleGenerate = () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    void generate();
  };

  const handleGenerateWithGate = () => {
    if (!isPro && pastPlans.length >= 4) {
      setShowPaywall(true);
      return;
    }
    handleGenerate();
  };

  return (
    <Screen>
      <PaywallModal
        visible={showPaywall}
        onClose={() => setShowPaywall(false)}
        feature="Unlimited meal plans"
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refresh} tintColor={Colors.primary} />
        }
      >
        <FadeIn>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: 12,
              marginBottom: 16,
            }}
          >
            <Text style={{ fontSize: 28, fontWeight: '700', color: Colors.ink }}>Your Week</Text>
            <Pressable
              onPress={handleGenerateWithGate}
              accessibilityRole="button"
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 12,
                backgroundColor: Colors.primaryLight,
              }}
            >
              <Ionicons
                name={generating ? 'reload-outline' : 'add-circle-outline'}
                size={16}
                color={Colors.primaryDark}
              />
              <Text style={{ color: Colors.primaryDark, fontWeight: '600', fontSize: 13 }}>
                {generating ? 'Generating…' : 'New Plan'}
              </Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 16 }}
          >
            {DAYS_SHORT.map((short, i) => (
              <Pressable
                key={short}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setActiveDay(i);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: i === activeDay }}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  borderRadius: 12,
                  marginRight: 8,
                  backgroundColor: i === activeDay ? Colors.primary : Colors.surface,
                  borderWidth: 1,
                  borderColor: i === activeDay ? Colors.primary : Colors.line,
                }}
              >
                <Text
                  style={{
                    color: i === activeDay ? '#FFFFFF' : Colors.inkSecondary,
                    fontWeight: '600',
                  }}
                >
                  {short}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {plan && day ? (
            <MealPlanDay day={day} onSwap={handleSwap} />
          ) : (
            <Card>
              <EmptyState
                iconName="calendar-outline"
                title="No plan yet"
                subtitle="Generate your first 7-day Egyptian meal plan."
              />
              <Button title="Generate plan" onPress={handleGenerateWithGate} loading={generating} />
            </Card>
          )}

          <Pressable
            onPress={() => setShowPast(!showPast)}
            style={{ marginTop: 32, paddingVertical: 12, alignItems: 'center' }}
            accessibilityRole="button"
          >
            <Text style={{ color: Colors.inkSecondary, fontWeight: '600' }}>
              {showPast ? '▾' : '▸'} Previous Plans ({pastPlans.length})
            </Text>
          </Pressable>
          {showPast &&
            pastPlans.map((p) => (
              <Card key={p.id} style={{ marginBottom: 8 }}>
                <Text style={{ color: Colors.ink, fontWeight: '600' }}>
                  Week of {new Date(p.week_start_date).toLocaleDateString()}
                </Text>
                <Text style={{ color: Colors.inkTertiary, fontSize: 13, marginTop: 4 }}>
                  {p.plan_json.daily_calories} kcal/day target
                </Text>
              </Card>
            ))}
        </FadeIn>
      </ScrollView>
    </Screen>
  );
}
