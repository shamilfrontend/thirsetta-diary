import { describe, expect, it } from 'vitest'
import { SCHEMA_VERSION } from '../plugins/persist'
import { decodeDiary, emptyDiary, encodeDiary, type DiaryState } from './backup'

const diary: DiaryState = {
  profile: {
    heightCm: 170,
    goalKg: 70,
    startKg: 90,
    doseWeekday: 1,
    doseTime: '09:00',
    courseStart: '2026-01-05',
    doseMg: 5,
    sex: 'female',
    age: 36,
    onboardingDone: true,
  },
  injections: {
    items: [{ id: 'shot-1', at: '2026-01-05T06:00:00.000Z', mg: 5, zone: 'abdomen', side: 'left' }],
  },
  weights: {
    items: [{ id: 'w-1', at: '2026-01-05', kg: 90, createdAt: '2026-01-05T06:00:00.000Z' }],
  },
  measurements: {
    items: [{ id: 'm-1', kind: 'waist', at: '2026-01-05', cm: 80, createdAt: '2026-01-05T06:00:00.000Z' }],
  },
}

describe('decodeDiary', () => {
  it('читает копию текущей схемы', () => {
    expect(decodeDiary(encodeDiary(diary))).toEqual({ ok: true, state: diary })
  })

  it('игнорирует старое поле единиц', () => {
    const raw = JSON.parse(encodeDiary(diary)) as { state: { profile: Record<string, unknown> } }
    raw.state.profile.unit = 'imperial'
    const decoded = decodeDiary(JSON.stringify(raw))
    expect(decoded.ok).toBe(true)
    if (decoded.ok) expect(decoded.state.profile).not.toHaveProperty('unit')
  })

  it('не принимает более новую схему', () => {
    const raw = JSON.stringify({ version: SCHEMA_VERSION + 1, state: diary })
    expect(decodeDiary(raw)).toEqual({ ok: false, message: 'Эта копия из более новой версии дневника.' })
  })

  it('отклоняет повреждённый файл', () => {
    expect(decodeDiary('не json').ok).toBe(false)
    expect(decodeDiary('[]').ok).toBe(false)
    expect(decodeDiary(JSON.stringify({ version: 1, state: { profile: {} } })).ok).toBe(false)
  })

  it('пустой дневник кодируется и читается', () => {
    expect(decodeDiary(encodeDiary(emptyDiary()))).toEqual({ ok: true, state: emptyDiary() })
  })
})
