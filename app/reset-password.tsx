import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Screen } from '@/components/Screen';
import { updatePassword } from '@/hooks/useAuth';
import { Colors } from '@/constants/colors';

export default function ResetPassword() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handle = async () => {
    setErr(null);
    if (password.length < 8) {
      setErr('Password must be at least 8 characters');
      return;
    }
    if (password !== confirm) {
      setErr('Passwords do not match');
      return;
    }
    setSubmitting(true);
    const { error } = await updatePassword(password);
    setSubmitting(false);
    if (error) {
      setErr(error.message);
      return;
    }
    setDone(true);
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
            New password
          </Text>
          <Text style={{ fontSize: 16, color: Colors.inkSecondary, marginBottom: 32 }}>
            Choose a new password for your account.
          </Text>
          {done ? (
            <>
              <Text style={{ color: Colors.primary, fontSize: 16, marginBottom: 24 }}>
                Your password has been updated.
              </Text>
              <Button title="Continue" onPress={() => router.replace('/(tabs)')} />
            </>
          ) : (
            <>
              <Input
                label="New password"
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
              {err ? <Text style={{ color: Colors.danger, marginBottom: 12 }}>{err}</Text> : null}
              <Button title="Update password" onPress={handle} loading={submitting} />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
