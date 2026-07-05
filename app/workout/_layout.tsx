import { Stack } from 'expo-router';
import { Colors } from '@/constants/colors';

export default function WorkoutLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerTintColor: Colors.ink,
        headerStyle: { backgroundColor: Colors.background },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: Colors.background },
      }}
    >
      <Stack.Screen name="session" options={{ title: "Today's Workout" }} />
      <Stack.Screen name="progress" options={{ title: 'Workout Progress' }} />
    </Stack>
  );
}
