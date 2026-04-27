import { View, ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/colors';

type Props = ViewProps & {
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
};

export function Screen({ children, style, edges = ['top'], ...rest }: Props) {
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: Colors.background }}>
      <View style={[{ flex: 1, paddingHorizontal: 20 }, style]} {...rest}>
        {children}
      </View>
    </SafeAreaView>
  );
}
