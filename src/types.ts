export type Injection = {
  id: string
  at: string
  mg?: number
}

export type WeightEntry = {
  id: string
  at: string
  kg: number
  createdAt: string
}

export type MeasureKind =
  | 'neck'
  | 'chest'
  | 'underchest'
  | 'biceps'
  | 'waist'
  | 'forearm'
  | 'wrist'
  | 'stomach'
  | 'hips'
  | 'thighs'
  | 'knee'
  | 'calf'
  | 'ankle'

export type ActivityLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7

export type ActivityEntry = {
  id: string
  at: string
  level: ActivityLevel
  createdAt: string
}

export type Measurement = {
  id: string
  kind: MeasureKind
  at: string
  cm: number
  createdAt: string
}

export type UnitSystem = 'metric' | 'imperial'

export type Sex = 'female' | 'male'

export type Period = 'day' | 'week' | 'month'
