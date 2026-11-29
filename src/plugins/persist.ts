import type { PiniaPluginContext } from 'pinia'

export const SCHEMA_VERSION = 1

export type DecodeResult =
  | { ok: true; state: Record<string, unknown> }
  | { ok: false; drop: boolean }

export function decodePersisted(raw: string): DecodeResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, drop: true }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { ok: false, drop: true }
  const record = parsed as Record<string, unknown>
  if ('version' in record || 'state' in record) {
    const version = record.version
    const state = record.state
    if (typeof version !== 'number' || !state || typeof state !== 'object' || Array.isArray(state)) {
      return { ok: false, drop: true }
    }
    if (version > SCHEMA_VERSION) return { ok: false, drop: false }
    return { ok: true, state: state as Record<string, unknown> }
  }
  return { ok: true, state: record }
}

export function encodePersisted(state: object): string {
  return JSON.stringify({ version: SCHEMA_VERSION, state })
}

export function preparePersistedState(storeId: string, state: Record<string, unknown>): Record<string, unknown> {
  if (storeId !== 'profile' || !('unit' in state)) return state
  const next = { ...state }
  delete next.unit
  return next
}

export function persistPlugin({ store }: PiniaPluginContext) {
  const storageKey = `tirzetta:${store.$id}`
  let raw: string | null = null
  try {
    raw = localStorage.getItem(storageKey)
  } catch {
    raw = null
  }
  if (raw) {
    const decoded = decodePersisted(raw)
    if (decoded.ok) {
      const state = preparePersistedState(store.$id, decoded.state)
      ;(store.$patch as (state: Record<string, unknown>) => void)(state)
      if (state !== decoded.state) {
        try {
          localStorage.setItem(storageKey, encodePersisted(state))
        } catch {
          // Хранилище может быть недоступно.
        }
      }
    }
    else if (decoded.drop) {
      try {
        localStorage.removeItem(storageKey)
      } catch {
        // Хранилище может быть недоступно.
      }
    }
  }

  store.$subscribe((_mutation, state) => {
    try {
      localStorage.setItem(storageKey, encodePersisted(state))
    } catch {
      // Хранилище может быть недоступно в приватном режиме.
    }
  }, { detached: true })
}
