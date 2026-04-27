import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Colors } from '@/constants/colors';

type Props = {
  consumed: number;
  target: number;
  size?: number;
  strokeWidth?: number;
};

export function CalorieRing({ consumed, target, size = 220, strokeWidth = 16 }: Props) {
  const safeTarget = Math.max(target, 1);
  const pct = Math.min(consumed / safeTarget, 1);
  const radius = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * radius;
  const offset = circ * (1 - pct);
  const remaining = Math.max(safeTarget - consumed, 0);
  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      accessibilityLabel={`${Math.round(consumed)} of ${target} calories consumed`}
    >
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={Colors.primaryLight}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={Colors.primary}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }}>
        <Text style={{ fontSize: 36, fontWeight: '700', color: Colors.ink }}>
          {Math.round(consumed)}
        </Text>
        <Text style={{ fontSize: 14, color: Colors.inkSecondary }}>of {target} kcal</Text>
        <Text style={{ fontSize: 12, color: Colors.inkTertiary, marginTop: 2 }}>
          {remaining} left
        </Text>
      </View>
    </View>
  );
}
