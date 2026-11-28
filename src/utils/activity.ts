import type { ActivityLevel } from '../types'

export const ACTIVITY_LEVELS: { id: ActivityLevel; label: string }[] = [
  { id: 1, label: 'Без физ.нагрузки (сидячая работа)' },
  { id: 2, label: 'Физ.нагрузка 3 раза в неделю' },
  { id: 3, label: 'Физ.нагрузка 5 раз в неделю' },
  { id: 4, label: 'Физ.нагрузка 5 раз в неделю (интенсивно)' },
  { id: 5, label: 'Ежедневная физическая нагрузка' },
  { id: 6, label: 'Ежедневная интенсивная физическая нагрузка' },
  { id: 7, label: 'Ежедневная физ.нагрузка и физическая работа' },
]

export function isActivityLevel(value: number): value is ActivityLevel {
  return ACTIVITY_LEVELS.some((item) => item.id === value)
}

export function activityLabel(level: ActivityLevel): string {
  return ACTIVITY_LEVELS.find((item) => item.id === level)?.label ?? String(level)
}
