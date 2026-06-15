import { Pressable, ScrollView, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Colors } from '@/constants/colors';

type LegalScreenProps = {
  title: string;
  body: string;
};

export function LegalScreen({ title, body }: LegalScreenProps) {
  const router = useRouter();
  return (
    <Screen edges={['top', 'bottom']}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/login'))}
        accessibilityRole="button"
        accessibilityLabel="Back"
        style={{ paddingVertical: 16 }}
        hitSlop={12}
      >
        <Text style={{ color: Colors.primary, fontWeight: '600', fontSize: 16 }}>‹ Back</Text>
      </Pressable>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 48 }}
      >
        <Text style={{ fontSize: 24, fontWeight: '700', color: Colors.ink, marginBottom: 16 }}>
          {title}
        </Text>
        <Text style={{ fontSize: 14, lineHeight: 22, color: Colors.inkSecondary }}>{body}</Text>
      </ScrollView>
    </Screen>
  );
}
