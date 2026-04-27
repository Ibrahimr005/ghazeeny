import { Pressable, View, ViewProps } from 'react-native';
import { Colors, Radius, Shadow } from '@/constants/colors';

type Props = ViewProps & {
  onPress?: () => void;
  padding?: number;
};

export function Card({ children, style, onPress, padding = 20, ...rest }: Props) {
  const baseStyle = {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding,
    ...Shadow.md,
  } as const;
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [baseStyle, pressed && { opacity: 0.85 }, style]}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View style={[baseStyle, style]} {...rest}>
      {children}
    </View>
  );
}
