import { useState } from 'react';
import { Text, TextInput, TextInputProps, View } from 'react-native';
import { Colors, Radius } from '@/constants/colors';

type Props = TextInputProps & {
  label?: string;
  error?: string;
};

export function Input({ label, error, style, ...rest }: Props) {
  const [focused, setFocused] = useState(false);
  const borderColor = error ? Colors.danger : focused ? Colors.primary : Colors.line;
  return (
    <View style={{ marginBottom: 16 }}>
      {label ? (
        <Text style={{ color: Colors.inkSecondary, fontSize: 13, fontWeight: '600', marginBottom: 6 }}>
          {label}
        </Text>
      ) : null}
      <TextInput
        {...rest}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        placeholderTextColor={Colors.inkTertiary}
        style={[
          {
            backgroundColor: Colors.surface,
            borderColor,
            borderWidth: 1,
            borderRadius: Radius.md,
            minHeight: 48,
            paddingHorizontal: 16,
            paddingVertical: 12,
            fontSize: 16,
            color: Colors.ink,
          },
          style,
        ]}
      />
      {error ? (
        <Text style={{ color: Colors.danger, fontSize: 12, marginTop: 4 }}>{error}</Text>
      ) : null}
    </View>
  );
}
