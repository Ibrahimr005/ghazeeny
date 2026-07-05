import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Screen } from '@/components/Screen';
import { resetPassword } from '@/hooks/useAuth';
import { Colors } from '@/constants/colors';

export default function ForgotPassword() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handle = async () => {
    setErr(null);
    if (!email.trim()) {
      setErr('Enter your email');
      return;
    }
    setSubmitting(true);
    const { error } = await resetPassword(email.trim());
    setSubmitting(false);
    if (error) {
      setErr(error.message);
      return;
    }
    setSent(true);
  };

  return (
    <Screen edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingTop: 72, paddingBottom: Math.max(insets.bottom, 24) }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={{ fontSize: 32, fontWeight: '700', color: Colors.ink, marginBottom: 8 }}>
            Reset password
          </Text>
          <Text style={{ fontSize: 16, color: Colors.inkSecondary, marginBottom: 32 }}>
            Enter your email and we'll send you a link to set a new password.
          </Text>
          {sent ? (
            <Text style={{ color: Colors.primary, fontSize: 16, marginBottom: 24 }}>
              If an account exists for {email.trim()}, a reset link is on its way. Open it on this
              device to continue.
            </Text>
          ) : (
            <Input
              label="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              placeholder="you@example.com"
            />
          )}
          {err ? <Text style={{ color: Colors.danger, marginBottom: 12 }}>{err}</Text> : null}
          {sent ? (
            <Button title="Back to sign in" onPress={() => router.replace('/(auth)/login')} />
          ) : (
            <Button title="Send reset link" onPress={handle} loading={submitting} />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
