import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const CHANNEL_ID = 'ghazeeny';

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Ghazeeny Reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
    vibrationPattern: [0, 250, 250, 250],
  });
}

export async function setupNotifications(): Promise<void> {
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return;

  await ensureAndroidChannel();
  await Notifications.cancelAllScheduledNotificationsAsync();

  const channelId = Platform.OS === 'android' ? CHANNEL_ID : undefined;

  // 7am daily — check today's plan
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Good morning! ☀️',
      body: "Today's meal plan is ready in Ghazeeny.",
      ...(channelId && { channelId }),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 7,
      minute: 0,
    },
  });

  // 8pm daily — log what you ate
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Evening check-in 🌙',
      body: 'Did you track all your meals today?',
      ...(channelId && { channelId }),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 20,
      minute: 0,
    },
  });

  // Monday 9am — weekly measurements
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Weekly check-in time 📏',
      body: 'Log your measurements and get a fresh meal plan!',
      ...(channelId && { channelId }),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: 2, // 1=Sunday, 2=Monday
      hour: 9,
      minute: 0,
    },
  });
}
