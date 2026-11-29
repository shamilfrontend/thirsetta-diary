export type ShotZone = 'abdomen' | 'thigh' | 'arm'

export type ShotSide = 'left' | 'right'

export type Injection = {
  id: string
  at: string
  mg?: number
  zone?: ShotZone
  side?: ShotSide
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

export type Measurement = {
  id: string
  kind: MeasureKind
  at: string
  cm: number
  createdAt: string
}

export type Sex = 'female' | 'male'

export type Period = 'day' | 'week' | 'month'
