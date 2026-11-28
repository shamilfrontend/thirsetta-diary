import type { MeasureKind, Measurement, Period } from '../types'
import { round1 } from './number'
import { buildSeries, type ChartPoint } from './weight'

export type MeasureSpec = {
  id: MeasureKind
  label: string
  tone: string
  color: string
  ink: string
  min: number
  max: number
}

export const MEASURES: MeasureSpec[] = [
  { id: 'neck', label: 'Обхват шеи', tone: 'neck', color: '#3aa8a0', ink: '#04221f', min: 20, max: 70 },
  { id: 'chest', label: 'Обхват груди', tone: 'chest', color: '#f07a4a', ink: '#ffffff', min: 50, max: 200 },
  { id: 'underchest', label: 'Обхват под грудью', tone: 'underchest', color: '#e07a9a', ink: '#ffffff', min: 40, max: 180 },
  { id: 'biceps', label: 'Обхват бицепса', tone: 'biceps', color: '#6f8fdb', ink: '#ffffff', min: 15, max: 70 },
  { id: 'waist', label: 'Обхват талии', tone: 'waist', color: '#5b8def', ink: '#ffffff', min: 40, max: 200 },
  { id: 'forearm', label: 'Обхват предплечья', tone: 'forearm', color: '#3d9ec4', ink: '#ffffff', min: 15, max: 50 },
  { id: 'wrist', label: 'Обхват запястья', tone: 'wrist', color: '#8ea0b8', ink: '#0e1a2b', min: 10, max: 30 },
  { id: 'stomach', label: 'Обхват живота', tone: 'stomach', color: '#e09a5b', ink: '#2a220f', min: 40, max: 200 },
  { id: 'hips', label: 'Обхват бёдер', tone: 'hips', color: '#f5b942', ink: '#2a220f', min: 50, max: 200 },
  { id: 'thighs', label: 'Обхват бедра', tone: 'thighs', color: '#a78bfa', ink: '#ffffff', min: 30, max: 120 },
  { id: 'knee', label: 'Обхват над коленом', tone: 'knee', color: '#5dbe86', ink: '#042215', min: 20, max: 90 },
  { id: 'calf', label: 'Обхват голени', tone: 'calf', color: '#4caf9a', ink: '#04221c', min: 20, max: 70 },
  { id: 'ankle', label: 'Обхват щиколотки', tone: 'ankle', color: '#9aa7bd', ink: '#0e1a2b', min: 12, max: 40 },
]

const BY_ID = new Map(MEASURES.map((item) => [item.id, item]))

export function measureSpec(kind: MeasureKind): MeasureSpec {
  return BY_ID.get(kind) ?? MEASURES[0]!
}

export function measureLabel(kind: MeasureKind): string {
  return measureSpec(kind).label
}

export function measureDeltaMessage(delta: number): string {
  const rounded = round1(delta)
  const amount = Math.abs(rounded).toFixed(1)
  if (rounded < 0) return `На ${amount} см меньше, чем в прошлый раз.`
  if (rounded > 0) return `На ${amount} см больше, чем в прошлый раз.`
  return 'Обхват не изменился с прошлого раза.'
}

export function buildMeasureChart(entries: Measurement[], period: Period): ChartPoint[] {
  return buildSeries(
    entries.map((entry) => ({ at: entry.at, value: entry.cm, createdAt: entry.createdAt })),
    period,
  )
}
