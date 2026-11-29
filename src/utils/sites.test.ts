import { describe, expect, it } from 'vitest'
import { formatSite, nextSite } from './sites'

describe('nextSite', () => {
  it('без прошлого места начинает с живота слева', () => {
    expect(nextSite(null)).toEqual({ zone: 'abdomen', side: 'left' })
    expect(nextSite({})).toEqual({ zone: 'abdomen', side: 'left' })
  })

  it('каждый раз предлагает другую зону', () => {
    const first = nextSite({ zone: 'abdomen', side: 'left' })
    expect(first.zone).not.toBe('abdomen')
    expect(first).toEqual({ zone: 'thigh', side: 'right' })
    expect(nextSite(first)).toEqual({ zone: 'arm', side: 'left' })
    expect(nextSite({ zone: 'arm', side: 'right' })).toEqual({ zone: 'abdomen', side: 'left' })
  })

  it('если сторона не записана, всё равно меняет зону', () => {
    expect(nextSite({ zone: 'abdomen' }).zone).toBe('thigh')
  })
})

describe('formatSite', () => {
  it('пишет место и сторону', () => {
    expect(formatSite('thigh', 'left')).toBe('Бедро, слева')
  })
})
