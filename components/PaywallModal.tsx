import { Alert, Linking, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Shadow, Spacing } from '@/constants/colors';
import { PRO_PRICE } from '@/hooks/useSubscription';

type PaywallModalProps = {
  visible: boolean;
  onClose: () => void;
  onSubscribe?: (plan: 'monthly' | 'yearly') => void | Promise<void>;
  feature?: string;
};

const PRO_PERKS = [
  { icon: 'calendar' as const, label: 'Unlimited meal plans' },
  { icon: 'chatbubbles' as const, label: 'Unlimited AI chat messages' },
  { icon: 'shuffle' as const, label: 'Unlimited meal swaps' },
  { icon: 'trending-up' as const, label: 'Advanced progress analytics' },
  { icon: 'flash' as const, label: 'Priority AI (faster responses)' },
  { icon: 'star' as const, label: 'Early access to new features' },
];

const APP_STORE_URL = 'https://apps.apple.com/app/ghazeeny';
const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.ghazeeny';

function openStore() {
  // TODO: Replace with RevenueCat IAP once store listings are live
  Alert.alert(
    'Ghazeeny Pro',
    'In-app purchase will be available when the app launches on the App Store and Google Play.',
    [
      { text: 'App Store', onPress: () => void Linking.openURL(APP_STORE_URL) },
      { text: 'Google Play', onPress: () => void Linking.openURL(PLAY_STORE_URL) },
      { text: 'Cancel', style: 'cancel' },
    ],
  );
}

export function PaywallModal({ visible, onClose, onSubscribe, feature }: PaywallModalProps) {
  const savePct = Math.round(
    ((PRO_PRICE.monthly * 12 - PRO_PRICE.yearly) / (PRO_PRICE.monthly * 12)) * 100,
  );
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <ScrollView
          contentContainerStyle={{ padding: Spacing.xl, paddingBottom: 48 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Close */}
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={{ alignSelf: 'flex-end', padding: Spacing.sm }}
          >
            <Ionicons name="close" size={24} color={Colors.inkSecondary} />
          </Pressable>

          {/* Crown icon */}
          <View style={{ alignItems: 'center', marginVertical: Spacing['2xl'] }}>
            <View
              style={{
                width: 80,
                height: 80,
                borderRadius: Radius.xl,
                backgroundColor: Colors.accentLight,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: Spacing.base,
                ...Shadow.md,
              }}
            >
              <Ionicons name="star" size={40} color={Colors.accent} />
            </View>
            <Text style={{ fontSize: 26, fontWeight: '700', color: Colors.ink, textAlign: 'center' }}>
              Ghazeeny Pro
            </Text>
            <Text
              style={{
                fontFamily: 'Cairo_400Regular',
                fontSize: 15,
                color: Colors.inkSecondary,
                marginTop: 6,
                textAlign: 'center',
              }}
            >
              غذّيني برو — خليك على المسار
            </Text>
            {feature ? (
              <View
                style={{
                  backgroundColor: Colors.accentLight,
                  borderRadius: Radius.full,
                  paddingHorizontal: Spacing.base,
                  paddingVertical: Spacing.xs,
                  marginTop: Spacing.md,
                }}
              >
                <Text style={{ color: Colors.accent, fontSize: 13, fontWeight: '600' }}>
                  Unlock: {feature}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Perks */}
          <View
            style={{
              backgroundColor: Colors.surface,
              borderRadius: Radius.xl,
              padding: Spacing.xl,
              marginBottom: Spacing.xl,
              ...Shadow.sm,
            }}
          >
            {PRO_PERKS.map((perk) => (
              <View
                key={perk.label}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: Spacing.sm,
                  gap: Spacing.md,
                }}
              >
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: Radius.sm,
                    backgroundColor: Colors.primaryLight,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name={perk.icon} size={16} color={Colors.primary} />
                </View>
                <Text style={{ fontSize: 15, color: Colors.ink, fontWeight: '500', flex: 1 }}>
                  {perk.label}
                </Text>
                <Ionicons name="checkmark-circle" size={18} color={Colors.primary} />
              </View>
            ))}
          </View>

          {/* Pricing cards */}
          <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.ink, marginBottom: Spacing.md }}>
            Choose a plan
          </Text>

          {/* Yearly (recommended) */}
          <View
            style={{
              backgroundColor: Colors.primary,
              borderRadius: Radius.lg,
              padding: Spacing.xl,
              marginBottom: Spacing.md,
              ...Shadow.md,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.xs }}>
                  <Text style={{ fontSize: 17, fontWeight: '700', color: '#FFFFFF' }}>Annual</Text>
                  <View
                    style={{
                      backgroundColor: Colors.accent,
                      borderRadius: Radius.full,
                      paddingHorizontal: Spacing.sm,
                      paddingVertical: 2,
                    }}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>SAVE {savePct}%</Text>
                  </View>
                </View>
                <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 13 }}>
                  {PRO_PRICE.yearly} {PRO_PRICE.currency}/year
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontSize: 26, fontWeight: '700', color: '#FFFFFF' }}>
                  {Math.round(PRO_PRICE.yearly / 12)}
                </Text>
                <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>EGP/mo</Text>
              </View>
            </View>

            <Pressable
              onPress={() => { onSubscribe ? onSubscribe('yearly') : openStore(); }}
              accessibilityRole="button"
              style={({ pressed }) => ({
                marginTop: Spacing.base,
                backgroundColor: pressed ? 'rgba(255,255,255,0.85)' : '#FFFFFF',
                borderRadius: Radius.md,
                paddingVertical: Spacing.md,
                alignItems: 'center',
              })}
            >
              <Text style={{ color: Colors.primary, fontWeight: '700', fontSize: 15 }}>
                Start Annual Plan
              </Text>
            </Pressable>
          </View>

          {/* Monthly */}
          <View
            style={{
              backgroundColor: Colors.surface,
              borderRadius: Radius.lg,
              padding: Spacing.xl,
              borderWidth: 1,
              borderColor: Colors.line,
              marginBottom: Spacing.xl,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 17, fontWeight: '700', color: Colors.ink }}>Monthly</Text>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontSize: 26, fontWeight: '700', color: Colors.ink }}>
                  {PRO_PRICE.monthly}
                </Text>
                <Text style={{ color: Colors.inkSecondary, fontSize: 12 }}>EGP/mo</Text>
              </View>
            </View>
            <Pressable
              onPress={() => { onSubscribe ? onSubscribe('monthly') : openStore(); }}
              accessibilityRole="button"
              style={({ pressed }) => ({
                marginTop: Spacing.base,
                backgroundColor: pressed ? Colors.primaryLight : Colors.background,
                borderRadius: Radius.md,
                paddingVertical: Spacing.md,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: Colors.primary,
              })}
            >
              <Text style={{ color: Colors.primary, fontWeight: '700', fontSize: 15 }}>
                Start Monthly Plan
              </Text>
            </Pressable>
          </View>

          <Text
            style={{
              textAlign: 'center',
              fontSize: 12,
              color: Colors.inkTertiary,
              lineHeight: 18,
            }}
          >
            Cancel anytime. No hidden fees.{'\n'}Payments processed securely through the App Store / Google Play.
          </Text>
        </ScrollView>
      </View>
    </Modal>
  );
}
