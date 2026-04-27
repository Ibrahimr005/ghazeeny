import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { Link } from 'expo-router';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Screen } from '@/components/Screen';
import { signUp } from '@/hooks/useAuth';
import { Colors } from '@/constants/colors';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handle = async () => {
    setErr(null);
    setInfo(null);
    if (!email || !password) {
      setErr('Enter your email and password');
      return;
    }
    if (password.length < 6) {
      setErr('Password must be at least 6 characters');
      return;
    }
    if (password !== confirm) {
      setErr('Passwords do not match');
      return;
    }
    setSubmitting(true);
    const { data, error } = await signUp(email, password);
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
    <Screen edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
          keyboardShouldPersistTaps="handled"
        >
          <Text
            style={{
              fontSize: 32,
              fontWeight: '700',
              color: Colors.ink,
              marginBottom: 8,
            }}
          >
            Create account
          </Text>
          <Text style={{ fontSize: 16, color: Colors.inkSecondary, marginBottom: 32 }}>
            Start your journey with Ghazeeny.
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
            placeholder="********"
          />
          {err ? (
            <Text style={{ color: Colors.danger, marginBottom: 12 }}>{err}</Text>
          ) : null}
          {info ? (
            <Text style={{ color: Colors.primary, marginBottom: 12 }}>{info}</Text>
          ) : null}
          <Button title="Create account" onPress={handle} loading={submitting} />
          <Text style={{ textAlign: 'center', marginTop: 24, color: Colors.inkSecondary }}>
            Already have an account?{' '}
            <Link
              href="/(auth)/login"
              style={{ color: Colors.primary, fontWeight: '600' }}
            >
              Sign in
            </Link>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
