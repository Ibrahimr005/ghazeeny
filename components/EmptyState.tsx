import { Text, View } from 'react-native';
import { Colors } from '@/constants/colors';

type Props = { title: string; subtitle?: string; emoji?: string };

export function EmptyState({ title, subtitle, emoji }: Props) {
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', padding: 32 }}>
      {emoji ? <Text style={{ fontSize: 48, marginBottom: 12 }}>{emoji}</Text> : null}
      <Text
        style={{
          color: Colors.ink,
          fontSize: 18,
          fontWeight: '600',
          marginBottom: 4,
          textAlign: 'center',
        }}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text style={{ color: Colors.inkSecondary, fontSize: 14, textAlign: 'center' }}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}
