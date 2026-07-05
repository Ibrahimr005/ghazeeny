import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Screen } from '@/components/Screen';
import { signUp } from '@/hooks/useAuth';
import { Colors, Radius, Spacing } from '@/constants/colors';

export default function Register() {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handle = async () => {
    setErr(null);
    setInfo(null);
    if (!email.trim() || !password) {
      setErr('Enter your email and password');
      return;
    }
    if (password.length < 8) {
      setErr('Password must be at least 8 characters');
      return;
    }
    if (password !== confirm) {
      setErr('Passwords do not match');
      return;
    }
    setSubmitting(true);
    const { data, error } = await signUp(email.trim(), password);
    setSubmitting(false);
    if (error) {
      setErr(error.message);
      return;
    }
    if (data?.user && !data?.session) {
      setInfo('Check your email to confirm your account, then sign in.');
    }
  };

  return (
    <Screen edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingBottom: Math.max(insets.bottom, 24) }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Brand header */}
          <View style={{ alignItems: 'center', paddingTop: 48, paddingBottom: 32 }}>
            <View
              style={{
                width: 72,
                height: 72,
                borderRadius: Radius.xl,
                backgroundColor: Colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 20,
              }}
            >
              <Ionicons name="leaf" size={36} color="#FFFFFF" />
            </View>
            <Text
              style={{
                fontFamily: 'Cairo_700Bold',
                fontSize: 28,
                fontWeight: '700',
                color: Colors.ink,
                letterSpacing: -0.4,
              }}
            >
              غذّيني
            </Text>
            <Text style={{ fontSize: 14, color: Colors.inkSecondary, marginTop: 4 }}>
              Start your nutrition journey today
            </Text>
          </View>

          {/* Form card */}
          <View
            style={{
              backgroundColor: Colors.surface,
              borderRadius: Radius.xl,
              padding: Spacing.xl,
              marginBottom: Spacing.base,
            }}
          >
            <Text style={{ fontSize: 22, fontWeight: '700', color: Colors.ink, marginBottom: 4 }}>
              Create account
            </Text>
            <Text style={{ fontSize: 14, color: Colors.inkSecondary, marginBottom: 24 }}>
              Free forever — upgrade anytime
            </Text>

            <Input
              label="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              placeholder="you@example.com"
            />
            <Input
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="At least 6 characters"
            />
            <Input
              label="Confirm password"
              value={confirm}
              onChangeText={setConfirm}
              secureTextEntry
              placeholder="Repeat your password"
            />

            {err ? (
              <View
                style={{
                  backgroundColor: '#FEF2F2',
                  borderRadius: Radius.sm,
                  padding: Spacing.sm,
                  marginBottom: Spacing.md,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: Spacing.sm,
                }}
              >
                <Ionicons name="alert-circle-outline" size={16} color={Colors.danger} />
                <Text style={{ color: Colors.danger, fontSize: 14, flex: 1 }}>{err}</Text>
              </View>
            ) : null}

            {info ? (
              <View
                style={{
                  backgroundColor: Colors.primaryLight,
                  borderRadius: Radius.sm,
                  padding: Spacing.sm,
                  marginBottom: Spacing.md,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: Spacing.sm,
                }}
              >
                <Ionicons name="mail-outline" size={16} color={Colors.primary} />
                <Text style={{ color: Colors.primaryDark, fontSize: 14, flex: 1 }}>{info}</Text>
              </View>
            ) : null}

            <Button title="Create account" onPress={handle} loading={submitting} />

            <Text
              style={{
                textAlign: 'center',
                marginTop: Spacing.base,
                fontSize: 12,
                lineHeight: 18,
                color: Colors.inkTertiary,
              }}
            >
              By creating an account you agree to our{' '}
              <Link href="/legal/terms" style={{ color: Colors.primary, fontWeight: '600' }}>
                Terms
              </Link>{' '}
              and{' '}
              <Link href="/legal/privacy" style={{ color: Colors.primary, fontWeight: '600' }}>
                Privacy Policy
              </Link>
              .
            </Text>
          </View>

          <Text style={{ textAlign: 'center', color: Colors.inkSecondary, fontSize: 14 }}>
            Already have an account?{' '}
            <Link href="/(auth)/login" style={{ color: Colors.primary, fontWeight: '700' }}>
              Sign in
            </Link>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
