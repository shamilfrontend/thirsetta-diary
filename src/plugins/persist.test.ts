import { describe, expect, it } from 'vitest'
import { SCHEMA_VERSION, decodePersisted, encodePersisted, preparePersistedState } from './persist'

describe('decodePersisted', () => {
  it('читает старую запись без версии как состояние', () => {
    const decoded = decodePersisted(JSON.stringify({ heightCm: 170, onboardingDone: true }))
    expect(decoded).toEqual({ ok: true, state: { heightCm: 170, onboardingDone: true } })
  })

  it('читает конверт текущей схемы', () => {
    const decoded = decodePersisted(encodePersisted({ doseMg: 5 }))
    expect(decoded).toEqual({ ok: true, state: { doseMg: 5 } })
  })

  it('не выбрасывает более новую схему', () => {
    const decoded = decodePersisted(JSON.stringify({ version: SCHEMA_VERSION + 3, state: { doseMg: 15 } }))
    expect(decoded).toEqual({ ok: false, drop: false })
  })

  it('сбрасывает битую запись', () => {
    expect(decodePersisted('не json')).toEqual({ ok: false, drop: true })
    expect(decodePersisted('[]')).toEqual({ ok: false, drop: true })
    expect(decodePersisted(JSON.stringify({ version: 1 }))).toEqual({ ok: false, drop: true })
  })
})

describe('preparePersistedState', () => {
  it('убирает старый переключатель единиц из профиля', () => {
    expect(preparePersistedState('profile', { heightCm: 170, unit: 'imperial' })).toEqual({ heightCm: 170 })
  })

  it('не трогает остальные сторы', () => {
    expect(preparePersistedState('weights', { unit: 'imperial' })).toEqual({ unit: 'imperial' })
  })
})
