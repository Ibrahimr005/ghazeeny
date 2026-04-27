import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { Link } from 'expo-router';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Screen } from '@/components/Screen';
import { signIn } from '@/hooks/useAuth';
import { Colors } from '@/constants/colors';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleLogin = async () => {
    setErr(null);
    if (!email || !password) {
      setErr('Enter your email and password');
      return;
    }
    setSubmitting(true);
    const { error } = await signIn(email, password);
    setSubmitting(false);
    if (error) setErr(error.message);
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
            Welcome back
          </Text>
          <Text style={{ fontSize: 16, color: Colors.inkSecondary, marginBottom: 32 }}>
            Sign in to continue with Ghazeeny.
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
            placeholder="********"
          />
          {err ? (
            <Text style={{ color: Colors.danger, marginBottom: 12 }}>{err}</Text>
          ) : null}
          <Button title="Sign in" onPress={handleLogin} loading={submitting} />
          <Text style={{ textAlign: 'center', marginTop: 24, color: Colors.inkSecondary }}>
            New here?{' '}
            <Link
              href="/(auth)/register"
              style={{ color: Colors.primary, fontWeight: '600' }}
            >
              Create an account
            </Link>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
