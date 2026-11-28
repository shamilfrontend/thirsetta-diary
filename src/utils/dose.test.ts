import { describe, expect, it } from 'vitest'
import { upcomingDose } from './dose'

function at(year: number, month: number, day: number, hours = 9, minutes = 0): Date {
  return new Date(year, month - 1, day, hours, minutes, 0, 0)
}

describe('upcomingDose', () => {
  it('без дня недели ставит следующий укол через 7 дней', () => {
    const last = at(2026, 11, 2, 9, 30)
    const next = upcomingDose(last, null, null, at(2026, 11, 3))
    expect(next).toEqual(at(2026, 11, 9, 9, 30))
  })

  it('подставляет время из профиля', () => {
    const last = at(2026, 11, 2, 9, 30)
    const next = upcomingDose(last, null, '21:15', at(2026, 11, 3))
    expect(next).toEqual(at(2026, 11, 9, 21, 15))
  })

  it('ищет ближайший выбранный день недели после последнего укола', () => {
    const last = at(2026, 11, 2, 8, 0)
    const next = upcomingDose(last, 3, '08:00', at(2026, 11, 2, 12))
    expect(next?.getDay()).toBe(3)
    expect(next).toEqual(at(2026, 11, 4, 8, 0))
  })

  it('до первого укола берёт день старта курса, если он ещё не прошёл', () => {
    const next = upcomingDose(null, null, '09:00', at(2026, 11, 1), '2026-11-03')
    expect(next).toEqual(at(2026, 11, 3, 9, 0))
  })

  it('без данных о курсе не назначает дату', () => {
    expect(upcomingDose(null, null, null, at(2026, 11, 1))).toBeNull()
  })
})
