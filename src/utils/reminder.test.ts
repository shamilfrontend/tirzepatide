import { describe, expect, it } from 'vitest'
import { formatDayMonth, formatTime } from './dates'
import { doseReminder, reminderStatusText } from './reminder'

describe('doseReminder', () => {
  const now = new Date(2026, 10, 29, 12, 0, 0, 0)
  const later = new Date(2026, 11, 1, 9, 0, 0, 0)

  it('ставит напоминание на будущее время укола', () => {
    expect(doseReminder(later, now, 'Седжаро')).toEqual({
      id: 1,
      title: 'Пора сделать укол',
      body: `Седжаро · ${formatDayMonth(later)} в ${formatTime(later)}`,
      at: later,
    })
  })

  it('не ставит напоминание в прошлое или без даты', () => {
    expect(doseReminder(now, later)).toBeNull()
    expect(doseReminder(now, now)).toBeNull()
    expect(doseReminder(null, now)).toBeNull()
  })
})

describe('reminderStatusText', () => {
  it('объясняет, где напоминание работает', () => {
    expect(reminderStatusText('browser')).toContain('браузере')
    expect(reminderStatusText('granted')).toContain('включено')
    expect(reminderStatusText('denied')).toContain('выключено')
    expect(reminderStatusText('prompt')).toContain('разрешение')
    expect(reminderStatusText('unavailable')).toContain('недоступно')
  })
})
