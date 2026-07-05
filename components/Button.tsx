import { useState } from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import { Colors } from '@/constants/colors';

type Props = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  loading?: boolean;
};

export function Button({ title, onPress, variant = 'primary', disabled, loading }: Props) {
  const isPrimary = variant === 'primary';
  const [pressed, setPressed] = useState(false);

  // NOTE: a plain style object (not the `style={({ pressed }) => ...}` function
  // form) is required here. NativeWind's component interop drops Pressable's
  // function-style prop, which renders the button invisible.
  const backgroundColor = disabled
    ? Colors.inkTertiary
    : isPrimary
    ? pressed
      ? Colors.primaryDark
      : Colors.primary
    : pressed
    ? Colors.background
    : Colors.surface;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!disabled }}
      style={{
        backgroundColor,
        borderWidth: isPrimary ? 0 : 1,
        borderColor: Colors.line,
        height: 56,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
      }}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? '#FFFFFF' : Colors.ink} />
      ) : (
        <Text style={{ color: isPrimary ? '#FFFFFF' : Colors.ink, fontSize: 16, fontWeight: '600' }}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}
