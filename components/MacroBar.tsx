import { Text, View } from 'react-native';
import { Colors } from '@/constants/colors';

type Props = {
  label: string;
  current: number;
  target: number;
  color: string;
};

export function MacroBar({ label, current, target, color }: Props) {
  const pct = target > 0 ? Math.min(current / target, 1) : 0;
  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: 4,
        }}
      >
        <Text style={{ color: Colors.inkSecondary, fontSize: 12, fontWeight: '600' }}>
          {label}
        </Text>
        <Text style={{ color: Colors.inkTertiary, fontSize: 12 }}>
          {Math.round(current)}/{target}g
        </Text>
      </View>
      <View
        style={{
          height: 6,
          backgroundColor: Colors.line,
          borderRadius: 3,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            width: `${pct * 100}%`,
            height: '100%',
            backgroundColor: color,
            borderRadius: 3,
          }}
        />
      </View>
    </View>
  );
}
