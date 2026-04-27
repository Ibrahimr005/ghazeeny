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
import { useRouter } from 'expo-router';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Input } from '@/components/Input';
import { Screen } from '@/components/Screen';
import { Colors } from '@/constants/colors';
import {
  type ActivityLevel,
  calculateDailyCalories,
  type Gender,
  type Goal,
} from '@/utils/nutrition';
import { useProfile } from '@/hooks/useProfile';

const STEPS = 9;
const HEALTH_OPTIONS = ['Diabetes', 'High BP', 'High Cholesterol', 'None'];

const GOALS: { v: Goal; emoji: string; en: string; ar: string }[] = [
  { v: 'lose', emoji: '🔥', en: 'Lose Weight', ar: 'خسارة وزن' },
  { v: 'gain', emoji: '💪', en: 'Gain Muscle', ar: 'زيادة عضل' },
  { v: 'maintain', emoji: '⚖️', en: 'Stay Healthy', ar: 'صحة عامة' },
];

const ACTIVITIES: { v: ActivityLevel; emoji: string; label: string }[] = [
  { v: 'sedentary', emoji: '🛋️', label: 'Not very active' },
  { v: 'light', emoji: '🚶', label: 'Lightly active' },
  { v: 'moderate', emoji: '🏃', label: 'Moderately active' },
  { v: 'active', emoji: '🏋️', label: 'Very active' },
];

export default function Onboarding() {
  const router = useRouter();
  const { upsertProfile } = useProfile();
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
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const next = () => {
    setErr(null);
    if (step === 1 && !name.trim()) {
      setErr('Please enter your name');
      return;
    }
    if (step === 2 && !gender) {
      setErr('Please choose');
      return;
    }
    if (step === 4 && !goal) {
      setErr('Please choose a goal');
      return;
    }
    if (step === 6 && !activity) {
      setErr('Please choose your activity level');
      return;
    }
    if (step === STEPS - 1) {
      void finish();
      return;
    }
    setStep(step + 1);
  };

  const back = () => {
    setErr(null);
    setStep(Math.max(0, step - 1));
  };

  const finish = async () => {
    if (!gender || !goal || !activity) return;
    setSubmitting(true);
    try {
      const target = calculateDailyCalories({
        weight,
        height,
        age,
        gender,
        activityLevel: activity,
        goal,
      });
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
      router.replace('/(tabs)');
    } catch (e) {
      const error = e as { message?: string };
      setErr(error?.message ?? 'Could not save your profile');
    } finally {
      setSubmitting(false);
    }
  };

  const target =
    goal && gender && activity
      ? calculateDailyCalories({
          weight,
          height,
          age,
          gender,
          activityLevel: activity,
          goal,
        })
      : 0;

  return (
    <Screen edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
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
          {step === 0 && (
            <View>
              <Text style={{ fontSize: 56, marginBottom: 12 }}>👋</Text>
              <Text
                style={{
                  fontSize: 32,
                  fontWeight: '700',
                  color: Colors.ink,
                  marginBottom: 12,
                }}
              >
                Meet Ghazeeny
              </Text>
              <Text style={{ fontSize: 16, color: Colors.inkSecondary, marginBottom: 8 }}>
                Your personal Egyptian nutritionist.
              </Text>
              <Text
                style={{
                  fontFamily: 'Cairo_400Regular',
                  fontSize: 16,
                  color: Colors.inkSecondary,
                  textAlign: 'right',
                  writingDirection: 'rtl',
                }}
              >
                طبيبك التغذوي في جيبك
              </Text>
            </View>
          )}
          {step === 1 && (
            <View>
              <Text
                style={{
                  fontSize: 28,
                  fontWeight: '700',
                  color: Colors.ink,
                  marginBottom: 24,
                }}
              >
                What's your name?
              </Text>
              <Input value={name} onChangeText={setName} placeholder="Your name" autoFocus />
            </View>
          )}
          {step === 2 && (
            <View>
              <Text
                style={{
                  fontSize: 28,
                  fontWeight: '700',
                  color: Colors.ink,
                  marginBottom: 24,
                }}
              >
                Tell us about you
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  color: Colors.inkSecondary,
                  fontWeight: '600',
                  marginBottom: 8,
                }}
              >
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
              <Text
                style={{
                  fontSize: 14,
                  color: Colors.inkSecondary,
                  fontWeight: '600',
                  marginBottom: 12,
                }}
              >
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
                      borderRadius: 16,
                      backgroundColor: gender === g ? Colors.primaryLight : Colors.surface,
                      borderWidth: 1,
                      borderColor: gender === g ? Colors.primary : Colors.line,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 32, marginBottom: 4 }}>
                      {g === 'male' ? '👨' : '👩'}
                    </Text>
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
          {step === 3 && (
            <View>
              <Text
                style={{
                  fontSize: 28,
                  fontWeight: '700',
                  color: Colors.ink,
                  marginBottom: 24,
                }}
              >
                Body measurements
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  color: Colors.inkSecondary,
                  fontWeight: '600',
                  marginBottom: 8,
                }}
              >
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
              <Text
                style={{
                  fontSize: 14,
                  color: Colors.inkSecondary,
                  fontWeight: '600',
                  marginBottom: 8,
                }}
              >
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
          {step === 4 && (
            <View>
              <Text
                style={{
                  fontSize: 28,
                  fontWeight: '700',
                  color: Colors.ink,
                  marginBottom: 24,
                }}
              >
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
                    borderRadius: 16,
                    backgroundColor: goal === g.v ? Colors.primaryLight : Colors.surface,
                    borderWidth: 1,
                    borderColor: goal === g.v ? Colors.primary : Colors.line,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ fontSize: 28, marginRight: 16 }}>{g.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: Colors.ink, fontWeight: '600', fontSize: 16 }}>
                      {g.en}
                    </Text>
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
                </Pressable>
              ))}
            </View>
          )}
          {step === 5 && (
            <View>
              <Text
                style={{
                  fontSize: 28,
                  fontWeight: '700',
                  color: Colors.ink,
                  marginBottom: 24,
                }}
              >
                Target weight
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  color: Colors.inkSecondary,
                  fontWeight: '600',
                  marginBottom: 8,
                }}
              >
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
          {step === 6 && (
            <View>
              <Text
                style={{
                  fontSize: 28,
                  fontWeight: '700',
                  color: Colors.ink,
                  marginBottom: 24,
                }}
              >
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
                    borderRadius: 16,
                    backgroundColor: activity === a.v ? Colors.primaryLight : Colors.surface,
                    borderWidth: 1,
                    borderColor: activity === a.v ? Colors.primary : Colors.line,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ fontSize: 24, marginRight: 12 }}>{a.emoji}</Text>
                  <Text style={{ color: Colors.ink, fontWeight: '600', fontSize: 15 }}>
                    {a.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
          {step === 7 && (
            <View>
              <Text
                style={{
                  fontSize: 28,
                  fontWeight: '700',
                  color: Colors.ink,
                  marginBottom: 16,
                }}
              >
                Health & food
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  color: Colors.inkSecondary,
                  fontWeight: '600',
                  marginBottom: 12,
                }}
              >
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
          {step === 8 && (
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 64, marginBottom: 8 }}>🎉</Text>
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
              <Text
                style={{
                  fontSize: 16,
                  color: Colors.inkSecondary,
                  textAlign: 'center',
                  marginBottom: 24,
                }}
              >
                Your daily target
              </Text>
              <View
                style={{
                  backgroundColor: Colors.primaryLight,
                  borderRadius: 16,
                  padding: 24,
                  alignItems: 'center',
                }}
              >
                <Text
                  style={{ fontSize: 48, fontWeight: '700', color: Colors.primaryDark }}
                >
                  {target}
                </Text>
                <Text style={{ fontSize: 14, color: Colors.primaryDark }}>kcal / day</Text>
              </View>
            </View>
          )}
          {err ? (
            <Text style={{ color: Colors.danger, marginTop: 12, textAlign: 'center' }}>
              {err}
            </Text>
          ) : null}
        </ScrollView>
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
