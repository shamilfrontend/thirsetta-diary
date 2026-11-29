import { SCHEMA_VERSION } from '../plugins/persist'
import type { Injection, Measurement, Sex, WeightEntry } from '../types'
import type { DoseMg } from './doses'
import { isDoseMg } from './doses'
import { isDateInput } from './dates'
import { MEASURES } from './measure'
import { isShotSide, isShotZone } from './sites'

const KINDS = new Set(MEASURES.map((item) => item.id))
const SEXES = new Set<Sex>(['female', 'male'])

export type ProfileSnapshot = {
  heightCm: number | null
  goalKg: number | null
  startKg: number | null
  doseWeekday: number | null
  doseTime: string | null
  courseStart: string | null
  doseMg: DoseMg | null
  sex: Sex | null
  age: number | null
  onboardingDone: boolean
}

export type DiaryState = {
  profile: ProfileSnapshot
  injections: { items: Injection[] }
  weights: { items: WeightEntry[] }
  measurements: { items: Measurement[] }
}

export type DiaryDecode =
  | { ok: true; state: DiaryState }
  | { ok: false; message: string }

const BROKEN = 'Файл не похож на копию дневника.'
const NEWER = 'Эта копия из более новой версии дневника.'

export function emptyDiary(): DiaryState {
  return {
    profile: {
      heightCm: null,
      goalKg: null,
      startKg: null,
      doseWeekday: null,
      doseTime: null,
      courseStart: null,
      doseMg: null,
      sex: null,
      age: null,
      onboardingDone: false,
    },
    injections: { items: [] },
    weights: { items: [] },
    measurements: { items: [] },
  }
}

export function encodeDiary(state: DiaryState): string {
  return JSON.stringify({ version: SCHEMA_VERSION, state })
}

export function decodeDiary(raw: string): DiaryDecode {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, message: BROKEN }
  }
  if (!isRecord(parsed)) return { ok: false, message: BROKEN }
  const version = parsed.version
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) return { ok: false, message: BROKEN }
  if (version > SCHEMA_VERSION) return { ok: false, message: NEWER }
  if (!isRecord(parsed.state)) return { ok: false, message: BROKEN }
  const profile = readProfile(parsed.state.profile)
  const injections = readInjections(parsed.state.injections)
  const weights = readWeights(parsed.state.weights)
  const measurements = readMeasurements(parsed.state.measurements)
  if (!profile || !injections || !weights || !measurements) return { ok: false, message: BROKEN }
  return { ok: true, state: { profile, injections, weights, measurements } }
}

function readProfile(value: unknown): ProfileSnapshot | null {
  if (!isRecord(value)) return null
  const heightCm = readNullableNumber(value.heightCm)
  const goalKg = readNullableNumber(value.goalKg)
  const startKg = readNullableNumber(value.startKg)
  const doseWeekday = readWeekday(value.doseWeekday)
  const doseTime = readClock(value.doseTime)
  const courseStart = readDate(value.courseStart)
  const doseMg = readDose(value.doseMg)
  const sex = readSex(value.sex)
  const age = readAge(value.age)
  const onboardingDone = readBoolean(value.onboardingDone)
  if (
    heightCm === undefined
    || goalKg === undefined
    || startKg === undefined
    || doseWeekday === undefined
    || doseTime === undefined
    || courseStart === undefined
    || doseMg === undefined
    || sex === undefined
    || age === undefined
    || onboardingDone === undefined
  ) return null
  return { heightCm, goalKg, startKg, doseWeekday, doseTime, courseStart, doseMg, sex, age, onboardingDone }
}

function readInjections(value: unknown): { items: Injection[] } | null {
  if (!isRecord(value) || !Array.isArray(value.items)) return null
  const items: Injection[] = []
  for (const item of value.items) {
    if (!isRecord(item) || typeof item.id !== 'string' || item.id === '') return null
    if (typeof item.at !== 'string' || !Number.isFinite(Date.parse(item.at))) return null
    const mg = readOptionalDose(item.mg)
    if (mg === undefined) return null
    const site = readSite(item)
    if (!site) return null
    const entry: Injection = { id: item.id, at: item.at }
    if (mg != null) entry.mg = mg
    if (site.zone && site.side) {
      entry.zone = site.zone
      entry.side = site.side
    }
    items.push(entry)
  }
  return { items }
}

function readWeights(value: unknown): { items: WeightEntry[] } | null {
  if (!isRecord(value) || !Array.isArray(value.items)) return null
  const items: WeightEntry[] = []
  for (const item of value.items) {
    const entry = readDated(item, 'kg')
    if (!entry) return null
    items.push({ id: entry.id, at: entry.at, kg: entry.value, createdAt: entry.createdAt })
  }
  return { items }
}

function readMeasurements(value: unknown): { items: Measurement[] } | null {
  if (!isRecord(value) || !Array.isArray(value.items)) return null
  const items: Measurement[] = []
  for (const item of value.items) {
    if (!isRecord(item) || typeof item.kind !== 'string' || !KINDS.has(item.kind as Measurement['kind'])) return null
    const entry = readDated(item, 'cm')
    if (!entry) return null
    items.push({
      id: entry.id,
      kind: item.kind as Measurement['kind'],
      at: entry.at,
      cm: entry.value,
      createdAt: entry.createdAt,
    })
  }
  return { items }
}

function readDated(value: unknown, field: 'kg' | 'cm'): { id: string; at: string; value: number; createdAt: string } | null {
  if (!isRecord(value) || typeof value.id !== 'string' || value.id === '') return null
  if (typeof value.at !== 'string' || !isDateInput(value.at)) return null
  if (typeof value.createdAt !== 'string' || value.createdAt === '') return null
  const amount = value[field]
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return null
  return { id: value.id, at: value.at, value: amount, createdAt: value.createdAt }
}

function readSite(value: Record<string, unknown>): { zone?: Injection['zone']; side?: Injection['side'] } | null {
  const zone = value.zone
  const side = value.side
  const hasZone = zone != null
  const hasSide = side != null
  if (!hasZone && !hasSide) return {}
  if (!isShotZone(zone) || !isShotSide(side)) return null
  return { zone, side }
}

function readNullableNumber(value: unknown): number | null | undefined {
  if (value == null) return null
  if (typeof value === 'number' && Number.isFinite(value)) return value
  return undefined
}

function readWeekday(value: unknown): number | null | undefined {
  if (value == null) return null
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 6) return value
  return undefined
}

function readClock(value: unknown): string | null | undefined {
  if (value == null) return null
  if (typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return value
  return undefined
}

function readDate(value: unknown): string | null | undefined {
  if (value == null) return null
  if (typeof value === 'string' && isDateInput(value)) return value
  return undefined
}

function readDose(value: unknown): DoseMg | null | undefined {
  if (value == null) return null
  if (typeof value === 'number' && isDoseMg(value)) return value
  return undefined
}

function readOptionalDose(value: unknown): DoseMg | null | undefined {
  if (value == null) return null
  return readDose(value)
}

function readSex(value: unknown): Sex | null | undefined {
  if (value == null) return null
  if (typeof value === 'string' && SEXES.has(value as Sex)) return value as Sex
  return undefined
}

function readAge(value: unknown): number | null | undefined {
  if (value == null) return null
  if (typeof value === 'number' && Number.isInteger(value) && value >= 18 && value <= 100) return value
  return undefined
}

function readBoolean(value: unknown): boolean | undefined {
  if (value == null) return false
  if (typeof value === 'boolean') return value
  return undefined
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}
