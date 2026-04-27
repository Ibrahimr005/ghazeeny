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
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => ({
        backgroundColor: disabled
          ? Colors.inkTertiary
          : isPrimary
          ? pressed
            ? Colors.primaryDark
            : Colors.primary
          : pressed
          ? Colors.background
          : Colors.surface,
        borderWidth: isPrimary ? 0 : 1,
        borderColor: Colors.line,
        height: 56,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
      })}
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
