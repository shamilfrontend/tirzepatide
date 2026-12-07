import { Capacitor } from '@capacitor/core'
import { doseReminder, DOSE_NOTIFICATION_ID, type ReminderAvailability } from '../utils/reminder'

export async function reminderAvailability(): Promise<ReminderAvailability> {
  if (!Capacitor.isNativePlatform()) return 'browser'
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications')
    const permission = await LocalNotifications.checkPermissions()
    if (permission.display === 'granted') return 'granted'
    if (permission.display === 'denied') return 'denied'
    return 'prompt'
  } catch {
    return 'unavailable'
  }
}

export async function syncDoseReminder(at: Date | null, drugName?: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications')
    await LocalNotifications.cancel({ notifications: [{ id: DOSE_NOTIFICATION_ID }] })
    const reminder = doseReminder(at, new Date(), drugName)
    if (!reminder) return
    let permission = await LocalNotifications.checkPermissions()
    if (permission.display === 'prompt' || permission.display === 'prompt-with-rationale') {
      permission = await LocalNotifications.requestPermissions()
    }
    if (permission.display !== 'granted') return
    let channelId: string | undefined
    try {
      await LocalNotifications.createChannel({
        id: 'dose',
        name: 'Укол',
        description: 'Напоминание о еженедельном уколе',
        importance: 4,
        visibility: 1,
      })
      channelId = 'dose'
    } catch {
      channelId = undefined
    }
    await LocalNotifications.schedule({
      notifications: [
        {
          id: reminder.id,
          title: reminder.title,
          body: reminder.body,
          schedule: { at: reminder.at, allowWhileIdle: true },
          ...(channelId ? { channelId } : {}),
        },
      ],
    })
  } catch {
    // Напоминание не должно мешать отметке укола.
  }
}
