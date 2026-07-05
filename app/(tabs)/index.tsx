import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { Button } from '@/components/Button';
import { CalorieRing } from '@/components/CalorieRing';
import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { MacroBar } from '@/components/MacroBar';
import { MealCard } from '@/components/MealCard';
import { Screen } from '@/components/Screen';
import { Skeleton } from '@/components/Skeleton';
import { Colors } from '@/constants/colors';
import { useMealPlan } from '@/hooks/useMealPlan';
import { useProfile } from '@/hooks/useProfile';
import { useProgress } from '@/hooks/useProgress';
import { getTodayEaten, setEaten } from '@/services/storage';
import type { Meal, MealTime } from '@/services/types';
import { daysSince, macroSplit } from '@/utils/nutrition';
import { rotatingMotivation, timeBasedGreeting } from '@/utils/greeting';

const ORDER: MealTime[] = ['breakfast', 'lunch', 'dinner', 'snack'];

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

function iconForGreeting(g: string): IoniconsName {
  return g === 'sun' ? 'sunny-outline' : g === 'cloud' ? 'partly-sunny-outline' : 'moon-outline';
}

function HomeSkeleton() {
  return (
    <View style={{ paddingTop: 12 }}>
      <Skeleton height={32} width="60%" style={{ marginBottom: 10 }} />
      <Skeleton height={16} width="80%" style={{ marginBottom: 32 }} />
      <View style={{ alignItems: 'center', marginBottom: 24 }}>
        <Skeleton height={180} width={180} borderRadius={90} />
      </View>
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 24 }}>
        <Skeleton height={64} style={{ flex: 1 }} />
        <Skeleton height={64} style={{ flex: 1 }} />
        <Skeleton height={64} style={{ flex: 1 }} />
      </View>
      <Skeleton height={24} width="40%" style={{ marginBottom: 12 }} />
      <Skeleton height={96} style={{ marginBottom: 8 }} borderRadius={16} />
      <Skeleton height={96} style={{ marginBottom: 8 }} borderRadius={16} />
      <Skeleton height={96} borderRadius={16} />
    </View>
  );
}

export default function Home() {
  const router = useRouter();
  const { profile, loading: profileLoading } = useProfile();
  const { plan, loading: planLoading, refresh: refreshPlan } = useMealPlan();
  const { lastCheckin, refresh: refreshProgress } = useProgress();
  const [eaten, setEatenState] = useState<Record<string, boolean>>({});

  const refresh = useCallback(() => {
    void refreshPlan();
    void refreshProgress();
  }, [refreshPlan, refreshProgress]);

  useEffect(() => {
    let alive = true;
    getTodayEaten(todayKey()).then((e) => {
      if (alive) setEatenState(e);
    });
    return () => {
      alive = false;
    };
  }, [plan?.id]);

  const greeting = timeBasedGreeting();
  const motivation = rotatingMotivation();

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const todayPlan =
    plan?.plan_json.days.find((d) => d.day === today) ?? plan?.plan_json.days[0];

  const consumed = todayPlan
    ? ORDER.reduce(
        (sum, mt) =>
          sum + (eaten[mt] && todayPlan.meals[mt] ? todayPlan.meals[mt].calories : 0),
        0,
      )
    : 0;
  const target = profile?.daily_calorie_target ?? 2000;
  const macros = macroSplit(target, profile?.goal ?? 'maintain');
  const consumedMacros = todayPlan
    ? ORDER.reduce(
        (acc, mt) => {
          const m: Meal | undefined = todayPlan.meals[mt];
          if (eaten[mt] && m)
            return { p: acc.p + m.protein, c: acc.c + m.carbs, f: acc.f + m.fat };
          return acc;
        },
        { p: 0, c: 0, f: 0 },
      )
    : { p: 0, c: 0, f: 0 };

  const sinceCheckin = daysSince(lastCheckin?.checkin_date);
  const showCheckinBanner = sinceCheckin >= 7;

  const onToggle = async (mt: MealTime) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const v = !eaten[mt];
    setEatenState({ ...eaten, [mt]: v });
    await setEaten(todayKey(), mt, v);
  };

  const isInitialLoad = (profileLoading || planLoading) && !profile && !plan;

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={!isInitialLoad && (profileLoading || planLoading)}
            onRefresh={refresh}
            tintColor={Colors.primary}
          />
        }
      >
        {isInitialLoad ? (
          <HomeSkeleton />
        ) : (
          <FadeIn>
            <View style={{ paddingTop: 12, marginBottom: 24 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ fontSize: 26, fontWeight: '700', color: Colors.ink }}>
                  {greeting.en}, {profile?.name ?? 'friend'}
                </Text>
                <Ionicons name={iconForGreeting(greeting.emoji)} size={22} color={Colors.primary} />
              </View>
              <Text
                style={{
                  fontFamily: 'Cairo_400Regular',
                  fontSize: 14,
                  color: Colors.inkSecondary,
                  marginTop: 4,
                  textAlign: 'right',
                  writingDirection: 'rtl',
                }}
              >
                {motivation.ar}
              </Text>
            </View>

            {showCheckinBanner && (
              <Card style={{ borderColor: Colors.primary, borderWidth: 2, marginBottom: 16 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <Ionicons name="fitness-outline" size={18} color={Colors.primary} />
                  <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.ink }}>
                    Time for your weekly check-in!
                  </Text>
                </View>
                <Text style={{ color: Colors.inkSecondary, marginBottom: 12 }}>
                  Update your measurements to get a new plan.
                </Text>
                <Button title="Start Check-in" onPress={() => router.push('/(tabs)/progress')} />
              </Card>
            )}

            <View style={{ alignItems: 'center', marginBottom: 16 }}>
              <CalorieRing consumed={consumed} target={target} />
            </View>

            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 24 }}>
              <MacroBar label="P" current={consumedMacros.p} target={macros.protein} color={Colors.macroProtein} />
              <MacroBar label="C" current={consumedMacros.c} target={macros.carbs} color={Colors.macroCarbs} />
              <MacroBar label="F" current={consumedMacros.f} target={macros.fat} color={Colors.macroFat} />
            </View>

            {/* One tap from Home → active workout session (≤2-tap rule). */}
            <Card onPress={() => router.push('/workout/session' as Href)} style={{ marginBottom: 24 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    backgroundColor: Colors.primaryLight,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="barbell-outline" size={24} color={Colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.ink }}>
                    Start Today's Workout
                  </Text>
                  <Text style={{ fontSize: 13, color: Colors.inkSecondary, marginTop: 2 }}>
                    Log sets in two taps · track your PRs
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={Colors.inkTertiary} />
              </View>
            </Card>

            <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.ink, marginBottom: 12 }}>
              Today's Plan
            </Text>
            {todayPlan ? (
              ORDER.map((mt) => {
                const meal: Meal | undefined = todayPlan.meals[mt];
                if (!meal) return null;
                return (
                  <MealCard
                    key={mt}
                    meal={meal}
                    mealTime={mt}
                    eaten={!!eaten[mt]}
                    onToggleEaten={() => void onToggle(mt)}
                    onPress={() =>
                      router.push({
                        pathname: '/(tabs)/chat',
                        params: { prefill: `حضّرت ${meal.name_ar} - رأيك؟` },
                      })
                    }
                  />
                );
              })
            ) : (
              <Card>
                <Text style={{ color: Colors.inkSecondary, marginBottom: 12 }}>
                  No plan yet. Generate one from the Plan tab.
                </Text>
                <Button
                  title="Go to My Plan"
                  variant="secondary"
                  onPress={() => router.push('/(tabs)/plan')}
                />
              </Card>
            )}
          </FadeIn>
        )}
      </ScrollView>
    </Screen>
  );
}
