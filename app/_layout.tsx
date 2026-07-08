import 'react-native-url-polyfill/auto';
import '../global.css';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  Cairo_400Regular,
  Cairo_600SemiBold,
  Cairo_700Bold,
} from '@expo-google-fonts/cairo';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';
import { useProfile } from '@/hooks/useProfile';
import { useDeepLinkAuth } from '@/hooks/useDeepLinkAuth';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Colors } from '@/constants/colors';

SplashScreen.preventAutoHideAsync().catch(() => {});

function AuthGate({ children }: { children: React.ReactNode }) {
  const { session, loading: authLoading } = useAuth();
  const { profile, loading: profileLoading } = useProfile();
  useNotifications();
  useDeepLinkAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (authLoading) return;
    const top = segments[0];
    const inAuth = top === '(auth)';
    const inOnboarding = top === 'onboarding';
    // Routes reachable regardless of auth/profile state: legal docs (viewable
    // when signed out) and the password-recovery screen (a recovery session is
    // active but must not be bounced into the tabs/onboarding flow).
    const inLegal = top === 'legal';
    const inReset = top === 'reset-password';
    if (inLegal || inReset) return;

    if (!session && !inAuth) {
      router.replace('/(auth)/login');
      return;
    }
    if (session && inAuth) {
      router.replace('/(tabs)');
      return;
    }
    if (session && !profileLoading) {
      const needsOnboarding = !profile || !profile.daily_calorie_target;
      if (needsOnboarding && !inOnboarding) {
        router.replace('/onboarding');
        return;
      }
      if (!needsOnboarding && inOnboarding) {
        router.replace('/(tabs)');
      }
    }
  }, [authLoading, session, profile, profileLoading, segments, router]);

  if (authLoading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: Colors.background,
        }}
      >
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }
  return <>{children}</>;
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_600SemiBold,
    Cairo_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <StatusBar style="dark" />
          <AuthGate>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: Colors.background },
              }}
            >
              {/* Names must match file-based routes: onboarding/ and legal/ have
                  no _layout, so their children register individually. */}
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="onboarding/index" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="workout" />
              <Stack.Screen name="reset-password" />
              <Stack.Screen name="legal/privacy" />
              <Stack.Screen name="legal/terms" />
            </Stack>
          </AuthGate>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}
