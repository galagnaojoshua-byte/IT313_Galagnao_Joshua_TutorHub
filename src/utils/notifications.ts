import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const REMINDER_KEY_PREFIX = 'tutorhub:reminder:';
const ANDROID_CHANNEL_ID = 'session-reminders';

/** Shows notifications while the app is open. */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: 'Session reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

/** Asks for permission the first time a reminder is needed. */
export async function requestNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) {
    return true;
  }
  if (!current.canAskAgain) {
    return false;
  }
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export interface ReminderInput {
  bookingId: string;
  subject: string;
  room: string;
  when: Date;
}

/** Stores the notification id so the reminder can be cancelled later. */
async function saveReminderId(bookingId: string, notificationId: string): Promise<void> {
  await AsyncStorage.setItem(`${REMINDER_KEY_PREFIX}${bookingId}`, notificationId);
}

/** Returns the saved notification id, if a reminder exists. */
export async function getReminderId(bookingId: string): Promise<string | null> {
  return AsyncStorage.getItem(`${REMINDER_KEY_PREFIX}${bookingId}`);
}

/** Schedules a local reminder and returns its notification id. */
export async function scheduleSessionReminder(input: ReminderInput): Promise<string> {
  await ensureAndroidChannel();

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: `Reminder: ${input.subject}`,
      body: `Your tutoring session starts soon in ${input.room}.`,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: input.when,
      channelId: ANDROID_CHANNEL_ID,
    },
  });

  await saveReminderId(input.bookingId, notificationId);
  return notificationId;
}

/** Cancels a saved reminder. Returns false when none was saved. */
export async function cancelSessionReminder(bookingId: string): Promise<boolean> {
  const notificationId = await getReminderId(bookingId);
  if (!notificationId) {
    return false;
  }
  await Notifications.cancelScheduledNotificationAsync(notificationId);
  await AsyncStorage.removeItem(`${REMINDER_KEY_PREFIX}${bookingId}`);
  return true;
}
