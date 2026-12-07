import { formatDayMonth, formatTime } from './dates'

export const DOSE_NOTIFICATION_ID = 1

export type DoseReminder = {
  id: number
  title: string
  body: string
  at: Date
}

export type ReminderAvailability = 'browser' | 'granted' | 'denied' | 'prompt' | 'unavailable'

export function reminderStatusText(kind: ReminderAvailability): string {
  if (kind === 'browser') return 'В браузере напоминания нет. Оно работает в приложении Android.'
  if (kind === 'granted') return 'Напоминание включено и придёт в приложении Android.'
  if (kind === 'denied') return 'Напоминание выключено в настройках Android.'
  if (kind === 'prompt') return 'Приложение Android спросит разрешение на напоминание.'
  return 'Напоминание в этом приложении недоступно.'
}

export function doseReminder(at: Date | null, now = new Date(), drugName?: string): DoseReminder | null {
  if (!at || at.getTime() <= now.getTime()) return null
  const name = drugName && drugName.trim() !== '' ? drugName : 'Укол'
  return {
    id: DOSE_NOTIFICATION_ID,
    title: 'Пора сделать укол',
    body: `${name} · ${formatDayMonth(at)} в ${formatTime(at)}`,
    at,
  }
}
