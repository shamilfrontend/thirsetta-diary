import { describe, expect, it } from 'vitest'
import { pastDoseSeries } from './doses'

describe('pastDoseSeries', () => {
  it('без ранней ступени пишет текущую дозу на все уколы', () => {
    expect(pastDoseSeries(3, 7.5, null)).toEqual([7.5, 7.5, 7.5])
  })

  it('первые уколы получают раннюю дозу, последние — текущую', () => {
    expect(pastDoseSeries(4, 5, { mg: 2.5, count: 2 })).toEqual([5, 5, 2.5, 2.5])
  })

  it('игнорирует раннюю ступень, если она покрывает весь курс', () => {
    expect(pastDoseSeries(3, 5, { mg: 2.5, count: 3 })).toEqual([5, 5, 5])
  })
})
