import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Input } from '@/components/Input';
import { Screen } from '@/components/Screen';
import { Colors, Radius, Spacing } from '@/constants/colors';
import { MEDICAL_DISCLAIMER_SHORT } from '@/constants/legal';
import {
  type ActivityLevel,
  calculateDailyCalories,
  type Gender,
  type Goal,
} from '@/utils/nutrition';
import { useProfile } from '@/hooks/useProfile';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/services/supabase';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

const STEPS = 9;
const HEALTH_OPTIONS = ['Diabetes', 'High BP', 'High Cholesterol', 'None'];

const GOALS: { v: Goal; icon: IoniconsName; en: string; ar: string }[] = [
  { v: 'lose', icon: 'trending-down-outline', en: 'Lose Weight', ar: 'خسارة وزن' },
  { v: 'gain', icon: 'barbell-outline', en: 'Gain Muscle', ar: 'زيادة عضل' },
  { v: 'maintain', icon: 'heart-outline', en: 'Stay Healthy', ar: 'صحة عامة' },
];

const ACTIVITIES: { v: ActivityLevel; icon: IoniconsName; label: string }[] = [
  { v: 'sedentary', icon: 'laptop-outline', label: 'Not very active' },
  { v: 'light', icon: 'walk-outline', label: 'Lightly active' },
  { v: 'moderate', icon: 'bicycle-outline', label: 'Moderately active' },
  { v: 'active', icon: 'fitness-outline', label: 'Very active' },
];

export default function Onboarding() {
  const router = useRouter();
  const { upsertProfile } = useProfile();
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [age, setAge] = useState(28);
  const [gender, setGender] = useState<Gender | null>(null);
  const [height, setHeight] = useState(170);
  const [weight, setWeight] = useState(75);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [targetWeight, setTargetWeight] = useState(70);
  const [activity, setActivity] = useState<ActivityLevel | null>(null);
  const [conditions, setConditions] = useState<string[]>([]);
  const [favs, setFavs] = useState('');
  const [consented, setConsented] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const next = () => {
    setErr(null);
    if (step === 0 && !consented) {
      setErr('Please agree to the Privacy Policy and Terms to continue');
      return;
    }
    if (step === 1 && !name.trim()) { setErr('Please enter your name'); return; }
    if (step === 2 && !gender) { setErr('Please choose'); return; }
    if (step === 4 && !goal) { setErr('Please choose a goal'); return; }
    if (step === 6 && !activity) { setErr('Please choose your activity level'); return; }
    if (step === STEPS - 1) { void finish(); return; }
    setStep(step + 1);
  };

  const back = () => { setErr(null); setStep(Math.max(0, step - 1)); };

  const finish = async () => {
    if (!gender || !goal || !activity) return;
    setSubmitting(true);
    try {
      const target = calculateDailyCalories({ weight, height, age, gender, activityLevel: activity, goal });
      const cleanedConditions = conditions.filter((c) => c !== 'None');
      await upsertProfile({
        name: name.trim(),
        age,
        gender,
        height_cm: height,
        weight_kg: weight,
        target_weight_kg: targetWeight,
        goal,
        activity_level: activity,
        health_conditions: cleanedConditions,
        daily_calorie_target: target,
      });
      // Seed long-term memory with the foods the user can't give up, so
      // Ghazeeny knows them from the very first visit. Best-effort: never block
      // onboarding completion on it.
      const lovedFoods = favs
        .split(/[,،\n]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 20);
      if (user && lovedFoods.length > 0) {
        try {
          await supabase.from('user_memory').upsert(
            {
              user_id: user.id,
              loved_foods: lovedFoods,
              last_updated: new Date().toISOString(),
            },
            { onConflict: 'user_id' },
          );
        } catch {
          // ignore — favourite foods are non-critical
        }
      }
      router.replace('/(tabs)');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not save your profile');
    } finally {
      setSubmitting(false);
    }
  };

  const target =
    goal && gender && activity
      ? calculateDailyCalories({ weight, height, age, gender, activityLevel: activity, goal })
      : 0;

  return (
    <Screen edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Progress bar */}
        <View style={{ flexDirection: 'row', gap: 6, marginVertical: 16 }}>
          {Array.from({ length: STEPS }).map((_, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                height: 4,
                borderRadius: 2,
                backgroundColor: i <= step ? Colors.primary : Colors.line,
              }}
            />
          ))}
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 24 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Step 0 — Welcome */}
          {step === 0 && (
            <View style={{ alignItems: 'center' }}>
              <View
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: Radius.xl,
                  backgroundColor: Colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: Spacing.xl,
                }}
              >
                <Ionicons name="leaf" size={44} color="#FFFFFF" />
              </View>
              <Text
                style={{
                  fontFamily: 'Cairo_700Bold',
                  fontSize: 34,
                  fontWeight: '700',
                  color: Colors.ink,
                  textAlign: 'center',
                  marginBottom: Spacing.md,
                }}
              >
                غذّيني
              </Text>
              <Text style={{ fontSize: 18, fontWeight: '600', color: Colors.ink, textAlign: 'center', marginBottom: Spacing.sm }}>
                Meet Ghazeeny
              </Text>
              <Text style={{ fontSize: 16, color: Colors.inkSecondary, textAlign: 'center' }}>
                Your personal Egyptian nutritionist
              </Text>

              <Pressable
                onPress={() => setConsented((c) => !c)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: consented }}
                accessibilityLabel="Agree to Privacy Policy and Terms"
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  gap: 10,
                  marginTop: Spacing.xl,
                  paddingHorizontal: Spacing.md,
                }}
              >
                <Ionicons
                  name={consented ? 'checkbox' : 'square-outline'}
                  size={24}
                  color={consented ? Colors.primary : Colors.inkTertiary}
                  style={{ marginTop: 1 }}
                />
                <Text style={{ flex: 1, fontSize: 13, color: Colors.inkSecondary, lineHeight: 19 }}>
                  I agree to the{' '}
                  <Link href="/legal/privacy" style={{ color: Colors.primary, fontWeight: '600' }}>
                    Privacy Policy
                  </Link>{' '}
                  and{' '}
                  <Link href="/legal/terms" style={{ color: Colors.primary, fontWeight: '600' }}>
                    Terms
                  </Link>
                  , and consent to Ghazeeny using my health information to personalize my plan.
                </Text>
              </Pressable>
            </View>
          )}

          {/* Step 1 — Name */}
          {step === 1 && (
            <View>
              <Text style={{ fontSize: 28, fontWeight: '700', color: Colors.ink, marginBottom: 24 }}>
                What's your name?
              </Text>
              <Input value={name} onChangeText={setName} placeholder="Your name" autoFocus />
            </View>
          )}

          {/* Step 2 — Age + Gender */}
          {step === 2 && (
            <View>
              <Text style={{ fontSize: 28, fontWeight: '700', color: Colors.ink, marginBottom: 24 }}>
                Tell us about you
              </Text>
              <Text style={{ fontSize: 14, color: Colors.inkSecondary, fontWeight: '600', marginBottom: 8 }}>
                Age: {age}
              </Text>
              <Slider
                minimumValue={14}
                maximumValue={90}
                step={1}
                value={age}
                onValueChange={setAge}
                minimumTrackTintColor={Colors.primary}
                thumbTintColor={Colors.primary}
                style={{ marginBottom: 24 }}
              />
              <Text style={{ fontSize: 14, color: Colors.inkSecondary, fontWeight: '600', marginBottom: 12 }}>
                Gender
              </Text>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                {(['male', 'female'] as Gender[]).map((g) => (
                  <Pressable
                    key={g}
                    onPress={() => setGender(g)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: gender === g }}
                    style={{
                      flex: 1,
                      paddingVertical: 24,
                      borderRadius: Radius.lg,
                      backgroundColor: gender === g ? Colors.primaryLight : Colors.surface,
                      borderWidth: 1,
                      borderColor: gender === g ? Colors.primary : Colors.line,
                      alignItems: 'center',
                      gap: Spacing.sm,
                    }}
                  >
                    <Ionicons
                      name={g === 'male' ? 'man-outline' : 'woman-outline'}
                      size={28}
                      color={gender === g ? Colors.primary : Colors.inkSecondary}
                    />
                    <Text
                      style={{
                        color: gender === g ? Colors.primaryDark : Colors.inkSecondary,
                        fontWeight: '600',
                        textTransform: 'capitalize',
                      }}
                    >
                      {g}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {/* Step 3 — Height + Weight */}
          {step === 3 && (
            <View>
              <Text style={{ fontSize: 28, fontWeight: '700', color: Colors.ink, marginBottom: 24 }}>
                Body measurements
              </Text>
              <Text style={{ fontSize: 14, color: Colors.inkSecondary, fontWeight: '600', marginBottom: 8 }}>
                Height: {height} cm
              </Text>
              <Slider
                minimumValue={140}
                maximumValue={210}
                step={1}
                value={height}
                onValueChange={setHeight}
                minimumTrackTintColor={Colors.primary}
                thumbTintColor={Colors.primary}
                style={{ marginBottom: 24 }}
              />
              <Text style={{ fontSize: 14, color: Colors.inkSecondary, fontWeight: '600', marginBottom: 8 }}>
                Weight: {weight} kg
              </Text>
              <Slider
                minimumValue={40}
                maximumValue={180}
                step={1}
                value={weight}
                onValueChange={setWeight}
                minimumTrackTintColor={Colors.primary}
                thumbTintColor={Colors.primary}
              />
            </View>
          )}

          {/* Step 4 — Goal */}
          {step === 4 && (
            <View>
              <Text style={{ fontSize: 28, fontWeight: '700', color: Colors.ink, marginBottom: 24 }}>
                What's your goal?
              </Text>
              {GOALS.map((g) => (
                <Pressable
                  key={g.v}
                  onPress={() => setGoal(g.v)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: goal === g.v }}
                  style={{
                    marginBottom: 12,
                    paddingVertical: 20,
                    paddingHorizontal: 16,
                    borderRadius: Radius.lg,
                    backgroundColor: goal === g.v ? Colors.primaryLight : Colors.surface,
                    borderWidth: 1,
                    borderColor: goal === g.v ? Colors.primary : Colors.line,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: Spacing.md,
                  }}
                >
                  <View
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: Radius.md,
                      backgroundColor: goal === g.v ? Colors.primary : Colors.background,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons
                      name={g.icon}
                      size={22}
                      color={goal === g.v ? '#FFFFFF' : Colors.inkSecondary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: Colors.ink, fontWeight: '600', fontSize: 16 }}>{g.en}</Text>
                    <Text
                      style={{
                        fontFamily: 'Cairo_400Regular',
                        color: Colors.inkSecondary,
                        fontSize: 13,
                        textAlign: 'right',
                        writingDirection: 'rtl',
                      }}
                    >
                      {g.ar}
                    </Text>
                  </View>
                  {goal === g.v && (
                    <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                  )}
                </Pressable>
              ))}
            </View>
          )}

          {/* Step 5 — Target weight */}
          {step === 5 && (
            <View>
              <Text style={{ fontSize: 28, fontWeight: '700', color: Colors.ink, marginBottom: 24 }}>
                Target weight
              </Text>
              <Text style={{ fontSize: 14, color: Colors.inkSecondary, fontWeight: '600', marginBottom: 8 }}>
                {targetWeight} kg ({targetWeight > weight ? '+' : ''}
                {(targetWeight - weight).toFixed(1)} kg)
              </Text>
              <Slider
                minimumValue={40}
                maximumValue={150}
                step={1}
                value={targetWeight}
                onValueChange={setTargetWeight}
                minimumTrackTintColor={Colors.primary}
                thumbTintColor={Colors.primary}
              />
            </View>
          )}

          {/* Step 6 — Activity */}
          {step === 6 && (
            <View>
              <Text style={{ fontSize: 28, fontWeight: '700', color: Colors.ink, marginBottom: 24 }}>
                Activity level
              </Text>
              {ACTIVITIES.map((a) => (
                <Pressable
                  key={a.v}
                  onPress={() => setActivity(a.v)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: activity === a.v }}
                  style={{
                    marginBottom: 12,
                    paddingVertical: 16,
                    paddingHorizontal: 16,
                    borderRadius: Radius.lg,
                    backgroundColor: activity === a.v ? Colors.primaryLight : Colors.surface,
                    borderWidth: 1,
                    borderColor: activity === a.v ? Colors.primary : Colors.line,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: Spacing.md,
                  }}
                >
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: Radius.sm,
                      backgroundColor: activity === a.v ? Colors.primary : Colors.background,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons
                      name={a.icon}
                      size={20}
                      color={activity === a.v ? '#FFFFFF' : Colors.inkSecondary}
                    />
                  </View>
                  <Text style={{ color: Colors.ink, fontWeight: '600', fontSize: 15, flex: 1 }}>
                    {a.label}
                  </Text>
                  {activity === a.v && (
                    <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                  )}
                </Pressable>
              ))}
            </View>
          )}

          {/* Step 7 — Health + Food */}
          {step === 7 && (
            <View>
              <Text style={{ fontSize: 28, fontWeight: '700', color: Colors.ink, marginBottom: 16 }}>
                Health & food
              </Text>
              <Text style={{ fontSize: 14, color: Colors.inkSecondary, fontWeight: '600', marginBottom: 12 }}>
                Any health conditions?
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 16 }}>
                {HEALTH_OPTIONS.map((c) => {
                  const sel = conditions.includes(c);
                  return (
                    <Chip
                      key={c}
                      label={c}
                      selected={sel}
                      onPress={() =>
                        setConditions((prev) =>
                          sel ? prev.filter((x) => x !== c) : [...prev, c],
                        )
                      }
                    />
                  );
                })}
              </View>
              <Input
                label="Anything you can't give up?"
                value={favs}
                onChangeText={setFavs}
                placeholder="e.g. طعمية، شاي بالسكر"
              />
            </View>
          )}

          {/* Step 8 — Summary */}
          {step === 8 && (
            <View style={{ alignItems: 'center' }}>
              <View
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: Radius.xl,
                  backgroundColor: Colors.primaryLight,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: Spacing.base,
                }}
              >
                <Ionicons name="checkmark-circle" size={48} color={Colors.primary} />
              </View>
              <Text
                style={{
                  fontSize: 28,
                  fontWeight: '700',
                  color: Colors.ink,
                  marginBottom: 12,
                  textAlign: 'center',
                }}
              >
                You're all set!
              </Text>
              <Text style={{ fontSize: 16, color: Colors.inkSecondary, textAlign: 'center', marginBottom: 24 }}>
                Your daily target
              </Text>
              <View
                style={{
                  backgroundColor: Colors.primary,
                  borderRadius: Radius.xl,
                  padding: 28,
                  alignItems: 'center',
                  marginBottom: 24,
                }}
              >
                <Text style={{ fontSize: 52, fontWeight: '700', color: '#FFFFFF' }}>{target}</Text>
                <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 4 }}>
                  kcal / day
                </Text>
              </View>
              <Text
                style={{
                  fontSize: 11,
                  lineHeight: 16,
                  color: Colors.inkTertiary,
                  textAlign: 'center',
                }}
              >
                {MEDICAL_DISCLAIMER_SHORT}
              </Text>
            </View>
          )}

          {err ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: Spacing.sm,
                marginTop: 12,
                backgroundColor: '#FEF2F2',
                borderRadius: Radius.sm,
                padding: Spacing.sm,
              }}
            >
              <Ionicons name="alert-circle-outline" size={16} color={Colors.danger} />
              <Text style={{ color: Colors.danger, flex: 1 }}>{err}</Text>
            </View>
          ) : null}
        </ScrollView>

        {/* Navigation */}
        <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 12 }}>
          {step > 0 && (
            <Pressable
              onPress={back}
              style={{ paddingHorizontal: 24, justifyContent: 'center' }}
              accessibilityRole="button"
            >
              <Text style={{ color: Colors.inkSecondary, fontWeight: '600' }}>Back</Text>
            </Pressable>
          )}
          <View style={{ flex: 1 }}>
            <Button
              title={step === STEPS - 1 ? "Let's go" : 'Next'}
              onPress={next}
              loading={submitting}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
