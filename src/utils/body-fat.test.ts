import { describe, expect, it } from 'vitest'
import { bodyFat, bodyFatHistory, fatCategory } from './body-fat'

describe('bodyFat', () => {
  it('считает среднее доступных методов для мужчины', () => {
    const result = bodyFat({
      sex: 'male',
      age: 30,
      heightCm: 180,
      weightKg: 80,
      measures: { neck: 38, waist: 90, hips: 98, forearm: 28, wrist: 17 },
    })
    expect(result.percent).not.toBeNull()
    expect(result.category).toBe(fatCategory(result.percent ?? 0, 'male'))
    expect(result.missing).toEqual([])
  })

  it('показывает, чего не хватает, если не посчитался ни один метод', () => {
    const result = bodyFat({
      sex: null,
      age: null,
      heightCm: null,
      weightKg: null,
      measures: {},
    })
    expect(result.percent).toBeNull()
    expect(result.missing.length).toBeGreaterThan(0)
  })

  it('формула Коверта Бейли для женщины до 30 лет совпадает с опубликованным примером', () => {
    const hips = 36 * 2.54
    const thigh = 21 * 2.54
    const calf = 12 * 2.54
    const wrist = 5.75 * 2.54
    const result = bodyFat({
      sex: 'female',
      age: 25,
      heightCm: null,
      weightKg: null,
      measures: { hips, thighs: thigh, calf, wrist },
    })
    expect(result.percent).toBeCloseTo(23, 0)
  })
})

describe('bodyFatHistory', () => {
  it('ставит точку в день замера и переносит предыдущие обхваты', () => {
    const points = bodyFatHistory(
      { sex: 'female', age: 25, heightCm: null },
      [],
      [
        { at: '2026-11-01', kind: 'hips', cm: 36 * 2.54, createdAt: '2026-11-01T09:00:00.000Z' },
        { at: '2026-11-01', kind: 'thighs', cm: 21 * 2.54, createdAt: '2026-11-01T09:00:00.000Z' },
        { at: '2026-11-01', kind: 'calf', cm: 12 * 2.54, createdAt: '2026-11-01T09:00:00.000Z' },
        { at: '2026-11-01', kind: 'wrist', cm: 5.75 * 2.54, createdAt: '2026-11-01T09:00:00.000Z' },
        { at: '2026-11-08', kind: 'waist', cm: 70, createdAt: '2026-11-08T09:00:00.000Z' },
      ],
    )
    expect(points).toHaveLength(2)
    expect(points[0]?.at).toBe('2026-11-01')
    expect(points[1]?.at).toBe('2026-11-08')
    expect(points[0]?.percent).toBe(points[1]?.percent)
  })
})
