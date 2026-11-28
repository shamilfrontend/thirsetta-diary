import type { MeasureKind, Sex } from '../types'
import { round1 } from './number'

const CM_PER_IN = 2.54
const LB_PER_KG = 2.2046226218

export type Circumferences = Partial<Record<MeasureKind, number>>

export type BodyFatInput = {
  sex: Sex | null
  age: number | null
  heightCm: number | null
  weightKg: number | null
  measures: Circumferences
}

export type BodyFatResult = {
  percent: number | null
  category: string | null
  missing: string[]
}

type Method = {
  name: string
  run: (input: BodyFatInput) => number | null
  gaps: (input: BodyFatInput) => string[]
}

const FEMALE_BANDS = [10, 14, 21, 25, 32]
const MALE_BANDS = [2, 6, 14, 18, 25]
const BAND_NAMES = ['Ниже нормы', 'Спортивный', 'Идеальный', 'Нормальный', 'Чрезмерный', 'Ожирение']

function inches(cm: number): number {
  return cm / CM_PER_IN
}

function pounds(kg: number): number {
  return kg * LB_PER_KG
}

function finitePercent(value: number): number | null {
  if (!Number.isFinite(value) || value <= 0 || value >= 75) return null
  return value
}

function need(input: BodyFatInput, fields: Array<keyof BodyFatInput | MeasureKind>): string[] {
  const missing: string[] = []
  for (const field of fields) {
    if (field === 'sex' && input.sex == null) missing.push('пол')
    else if (field === 'age' && input.age == null) missing.push('возраст')
    else if (field === 'heightCm' && (input.heightCm == null || input.heightCm <= 0)) missing.push('рост')
    else if (field === 'weightKg' && (input.weightKg == null || input.weightKg <= 0)) missing.push('вес')
    else if (field === 'measures') continue
    else if (typeof field === 'string' && field in measureNames && input.measures[field as MeasureKind] == null) {
      missing.push(measureNames[field as MeasureKind])
    }
  }
  return missing
}

const measureNames: Record<MeasureKind, string> = {
  neck: 'обхват шеи',
  chest: 'обхват груди',
  underchest: 'обхват под грудью',
  biceps: 'обхват бицепса',
  waist: 'обхват талии',
  forearm: 'обхват предплечья',
  wrist: 'обхват запястья',
  stomach: 'обхват живота',
  hips: 'обхват бёдер',
  thighs: 'обхват бедра',
  knee: 'обхват над коленом',
  calf: 'обхват голени',
  ankle: 'обхват щиколотки',
}

function cm(input: BodyFatInput, kind: MeasureKind): number | null {
  const value = input.measures[kind]
  return value != null && value > 0 ? value : null
}

function navy(input: BodyFatInput): number | null {
  if (input.sex == null || input.heightCm == null || input.heightCm <= 0) return null
  const height = input.heightCm
  const neck = cm(input, 'neck')
  const waist = cm(input, 'waist')
  if (neck == null || waist == null) return null
  if (input.sex === 'male') {
    if (waist <= neck) return null
    const density = 1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(height)
    return finitePercent(495 / density - 450)
  }
  const hips = cm(input, 'hips')
  if (hips == null || waist + hips <= neck) return null
  const density = 1.29579 - 0.35004 * Math.log10(waist + hips - neck) + 0.221 * Math.log10(height)
  return finitePercent(495 / density - 450)
}

function bailey(input: BodyFatInput): number | null {
  if (input.sex == null || input.age == null) return null
  const older = input.age > 30
  if (input.sex === 'female') {
    const hips = cm(input, 'hips')
    const thigh = cm(input, 'thighs')
    const calf = cm(input, 'calf')
    const wrist = cm(input, 'wrist')
    if (hips == null || thigh == null || calf == null || wrist == null) return null
    const value = older
      ? inches(hips) + inches(thigh) - 2 * inches(calf) - inches(wrist)
      : inches(hips) + 0.8 * inches(thigh) - 2 * inches(calf) - inches(wrist)
    return finitePercent(value)
  }
  const waist = cm(input, 'waist')
  const hips = cm(input, 'hips')
  const forearm = cm(input, 'forearm')
  const wrist = cm(input, 'wrist')
  if (waist == null || hips == null || forearm == null || wrist == null) return null
  const value = older
    ? inches(waist) + 0.5 * inches(hips) - 2.7 * inches(forearm) - inches(wrist)
    : inches(waist) + 0.5 * inches(hips) - 3 * inches(forearm) - inches(wrist)
  return finitePercent(value)
}

function fromBmi(input: BodyFatInput): number | null {
  if (input.sex == null || input.age == null || input.heightCm == null || input.weightKg == null) return null
  if (input.heightCm <= 0 || input.weightKg <= 0) return null
  const meters = input.heightCm / 100
  const bmi = input.weightKg / (meters * meters)
  const sex = input.sex === 'male' ? 1 : 0
  return finitePercent(1.2 * bmi + 0.23 * input.age - 10.8 * sex - 5.4)
}

function ymca(input: BodyFatInput, intercept: number): number | null {
  if (input.weightKg == null || input.weightKg <= 0) return null
  const waist = cm(input, 'waist')
  if (waist == null) return null
  const weight = pounds(input.weightKg)
  const fatLb = 4.15 * inches(waist) - 0.082 * weight - intercept
  return finitePercent((fatLb / weight) * 100)
}

function ymcaModified(input: BodyFatInput): number | null {
  if (input.sex == null) return null
  if (input.sex === 'male') return ymca(input, 94.42)
  if (input.weightKg == null || input.weightKg <= 0) return null
  const wrist = cm(input, 'wrist')
  const waist = cm(input, 'waist')
  const hips = cm(input, 'hips')
  const forearm = cm(input, 'forearm')
  if (wrist == null || waist == null || hips == null || forearm == null) return null
  const weight = pounds(input.weightKg)
  const fatLb = 0.268 * weight - 0.318 * inches(wrist) + 0.157 * inches(waist) + 0.245 * inches(hips) - 0.434 * inches(forearm) - 8.987
  return finitePercent((fatLb / weight) * 100)
}

const METHODS: Method[] = [
  {
    name: 'Флот США',
    run: navy,
    gaps: (input) => need(input, input.sex === 'male'
      ? ['sex', 'heightCm', 'neck', 'waist']
      : ['sex', 'heightCm', 'neck', 'waist', 'hips']),
  },
  {
    name: 'Коверт Бейли',
    run: bailey,
    gaps: (input) => need(input, input.sex === 'male'
      ? ['sex', 'age', 'waist', 'hips', 'forearm', 'wrist']
      : ['sex', 'age', 'hips', 'thighs', 'calf', 'wrist']),
  },
  {
    name: 'По ИМТ',
    run: fromBmi,
    gaps: (input) => need(input, ['sex', 'age', 'heightCm', 'weightKg']),
  },
  {
    name: 'YMCA',
    run: (input) => (input.sex == null ? null : ymca(input, input.sex === 'male' ? 98.42 : 76.76)),
    gaps: (input) => need(input, ['sex', 'weightKg', 'waist']),
  },
  {
    name: 'Дополнительный YMCA',
    run: ymcaModified,
    gaps: (input) => need(input, input.sex === 'female'
      ? ['sex', 'weightKg', 'wrist', 'waist', 'hips', 'forearm']
      : ['sex', 'weightKg', 'waist']),
  },
]

export function fatCategory(percent: number, sex: Sex): string {
  const bands = sex === 'female' ? FEMALE_BANDS : MALE_BANDS
  const index = bands.findIndex((edge) => percent < edge)
  return BAND_NAMES[index === -1 ? BAND_NAMES.length - 1 : index] ?? BAND_NAMES[0]!
}

export function bodyFat(input: BodyFatInput): BodyFatResult {
  const values: number[] = []
  const gaps: string[][] = []
  for (const method of METHODS) {
    const value = method.run(input)
    if (value == null) gaps.push(method.gaps(input))
    else values.push(value)
  }
  if (values.length === 0) {
    const closest = gaps.reduce<string[]>((best, current) => {
      const useful = current.filter((item) => item.length > 0)
      if (useful.length === 0) return best
      if (best.length === 0 || useful.length < best.length) return useful
      return best
    }, [])
    return { percent: null, category: null, missing: [...new Set(closest)] }
  }
  const percent = round1(values.reduce((sum, value) => sum + value, 0) / values.length)
  return {
    percent,
    category: input.sex ? fatCategory(percent, input.sex) : null,
    missing: [],
  }
}

export type FatPoint = {
  at: string
  percent: number
}

type DatedWeight = { at: string; kg: number; createdAt: string }
type DatedMeasure = { at: string; kind: MeasureKind; cm: number; createdAt: string }

function latestOnOrBefore<T extends { at: string; createdAt: string }>(items: T[], date: string): T | null {
  let found: T | null = null
  for (const item of items) {
    if (item.at > date) continue
    if (!found || item.at > found.at || (item.at === found.at && item.createdAt > found.createdAt)) found = item
  }
  return found
}

export function bodyFatHistory(
  profile: Pick<BodyFatInput, 'sex' | 'age' | 'heightCm'>,
  weights: DatedWeight[],
  measures: DatedMeasure[],
): FatPoint[] {
  const dates = new Set<string>()
  for (const item of weights) dates.add(item.at)
  for (const item of measures) dates.add(item.at)
  const points: FatPoint[] = []
  for (const at of [...dates].sort()) {
    const weight = latestOnOrBefore(weights, at)
    const ordered = measures.filter((item) => item.at <= at).sort((a, b) => a.at.localeCompare(b.at) || a.createdAt.localeCompare(b.createdAt))
    const latest: Circumferences = {}
    for (const item of ordered) latest[item.kind] = item.cm
    const result = bodyFat({
      sex: profile.sex,
      age: profile.age,
      heightCm: profile.heightCm,
      weightKg: weight?.kg ?? null,
      measures: latest,
    })
    if (result.percent != null) points.push({ at, percent: result.percent })
  }
  return points
}
