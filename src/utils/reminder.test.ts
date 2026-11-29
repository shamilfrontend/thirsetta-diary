import { describe, expect, it } from 'vitest'
import { formatDayMonth, formatTime } from './dates'
import { doseReminder } from './reminder'

describe('doseReminder', () => {
  const now = new Date(2026, 10, 29, 12, 0, 0, 0)
  const later = new Date(2026, 11, 1, 9, 0, 0, 0)

  it('ставит напоминание на будущее время укола', () => {
    expect(doseReminder(later, now)).toEqual({
      id: 1,
      title: 'Пора сделать укол',
      body: `Тирзетта · ${formatDayMonth(later)} в ${formatTime(later)}`,
      at: later,
    })
  })

  it('не ставит напоминание в прошлое или без даты', () => {
    expect(doseReminder(now, later)).toBeNull()
    expect(doseReminder(now, now)).toBeNull()
    expect(doseReminder(null, now)).toBeNull()
  })
})
