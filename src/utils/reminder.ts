import { formatDayMonth, formatTime } from './dates'

export const DOSE_NOTIFICATION_ID = 1

export type DoseReminder = {
  id: number
  title: string
  body: string
  at: Date
}

export function doseReminder(at: Date | null, now = new Date()): DoseReminder | null {
  if (!at || at.getTime() <= now.getTime()) return null
  return {
    id: DOSE_NOTIFICATION_ID,
    title: 'Пора сделать укол',
    body: `Тирзетта · ${formatDayMonth(at)} в ${formatTime(at)}`,
    at,
  }
}
