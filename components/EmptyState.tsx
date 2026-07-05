import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

type Props = {
  title: string;
  subtitle?: string;
  iconName?: IoniconsName;
};

export function EmptyState({ title, subtitle, iconName }: Props) {
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', padding: 32 }}>
      {iconName ? (
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: Colors.primaryLight,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
          }}
        >
          <Ionicons name={iconName} size={32} color={Colors.primary} />
        </View>
      ) : null}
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
        <Text style={{ color: Colors.inkSecondary, fontSize: 14, textAlign: 'center', lineHeight: 20 }}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}
