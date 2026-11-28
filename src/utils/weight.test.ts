import { describe, expect, it } from 'vitest'
import { chartBounds, goalProgress } from './weight'

describe('goalProgress', () => {
  it('считает долю пути от старта к цели', () => {
    expect(goalProgress(100, 80, 90)).toBe(50)
  })

  it('не считает цель, которая не ниже старта', () => {
    expect(goalProgress(80, 80, 79)).toBeNull()
    expect(goalProgress(80, 90, 85)).toBeNull()
  })

  it('зажимает прогресс в диапазон от 0 до 100', () => {
    expect(goalProgress(100, 80, 110)).toBe(0)
    expect(goalProgress(100, 80, 70)).toBe(100)
  })
})

describe('chartBounds', () => {
  it('раздвигает одинаковые значения', () => {
    const bounds = chartBounds([72, 72])
    expect(bounds.min).toBeLessThan(72)
    expect(bounds.max).toBeGreaterThan(72)
    expect(bounds.step).toBeGreaterThan(0)
  })

  it('вмещает ряд и берёт шаг из шкалы 1, 2, 5, 10, 20', () => {
    const bounds = chartBounds([50, 63, 70])
    expect(bounds.min).toBeLessThanOrEqual(50)
    expect(bounds.max).toBeGreaterThanOrEqual(70)
    expect([1, 2, 5, 10, 20]).toContain(bounds.step)
  })
})
