import type { ShotSide, ShotZone } from '../types'

export const SHOT_ZONES = ['abdomen', 'thigh', 'arm'] as const satisfies readonly ShotZone[]

export const SHOT_SIDES = ['left', 'right'] as const satisfies readonly ShotSide[]

export const ZONE_LABELS: Record<ShotZone, string> = {
  abdomen: 'Живот',
  thigh: 'Бедро',
  arm: 'Плечо',
}

export const SIDE_LABELS: Record<ShotSide, string> = {
  left: 'слева',
  right: 'справа',
}

export function isShotZone(value: unknown): value is ShotZone {
  return (SHOT_ZONES as readonly unknown[]).includes(value)
}

export function isShotSide(value: unknown): value is ShotSide {
  return (SHOT_SIDES as readonly unknown[]).includes(value)
}

export function formatSite(zone: ShotZone, side: ShotSide): string {
  return `${ZONE_LABELS[zone]}, ${SIDE_LABELS[side]}`
}

export function nextSite(last: { zone?: ShotZone; side?: ShotSide } | null): { zone: ShotZone; side: ShotSide } {
  if (!last?.zone || !isShotZone(last.zone)) return { zone: 'abdomen', side: 'left' }
  const zoneIndex = SHOT_ZONES.indexOf(last.zone)
  const sideIndex = last.side && isShotSide(last.side) ? SHOT_SIDES.indexOf(last.side) : -1
  return {
    zone: SHOT_ZONES[(zoneIndex + 1) % SHOT_ZONES.length]!,
    side: SHOT_SIDES[(sideIndex + 1) % SHOT_SIDES.length]!,
  }
}
