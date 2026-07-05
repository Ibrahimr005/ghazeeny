import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Screen } from '@/components/Screen';
import { signIn } from '@/hooks/useAuth';
import { Colors, Radius, Spacing } from '@/constants/colors';

export default function Login() {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleLogin = async () => {
    setErr(null);
    if (!email.trim() || !password) {
      setErr('Enter your email and password');
      return;
    }
    setSubmitting(true);
    const { error } = await signIn(email.trim(), password);
    setSubmitting(false);
    if (error) setErr(error.message);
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
          <View style={{ alignItems: 'center', paddingTop: 56, paddingBottom: 40 }}>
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
              Your Egyptian nutritionist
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
              Welcome back
            </Text>
            <Text style={{ fontSize: 14, color: Colors.inkSecondary, marginBottom: 24 }}>
              Sign in to continue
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
              placeholder="Your password"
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

            <Button title="Sign in" onPress={handleLogin} loading={submitting} />

            <Link
              href="/(auth)/forgot-password"
              style={{
                textAlign: 'center',
                marginTop: Spacing.base,
                color: Colors.primary,
                fontWeight: '600',
                fontSize: 14,
              }}
            >
              Forgot password?
            </Link>
          </View>

          <Text style={{ textAlign: 'center', color: Colors.inkSecondary, fontSize: 14 }}>
            New here?{' '}
            <Link href="/(auth)/register" style={{ color: Colors.primary, fontWeight: '700' }}>
              Create an account
            </Link>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
