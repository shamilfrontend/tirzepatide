import type { PiniaPluginContext } from 'pinia'
import { acceptStoreState } from '../utils/backup'

export const SCHEMA_VERSION = 1

export const STORAGE_FAILED_EVENT = 'tirzepatide:storage-failed'

let storageBroken = false
let storageNotice = false

export function takeStorageNotice(): boolean {
  const pending = storageNotice
  storageNotice = false
  return pending
}

function noteStorageSuccess() {
  storageBroken = false
}

function noteStorageFailure() {
  if (storageBroken) return
  storageBroken = true
  storageNotice = true
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(STORAGE_FAILED_EVENT))
}

function writeStorage(key: string, state: object) {
  try {
    localStorage.setItem(key, encodePersisted(state))
    noteStorageSuccess()
  } catch {
    noteStorageFailure()
  }
}

function removeStorage(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    noteStorageFailure()
  }
}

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
  const storageKey = `tirzepatide:${store.$id}`
  let raw: string | null = null
  try {
    raw = localStorage.getItem(storageKey)
  } catch {
    raw = null
  }
  if (raw) {
    const decoded = decodePersisted(raw)
    if (decoded.ok) {
      const accepted = acceptStoreState(store.$id, decoded.state)
      if (!accepted) removeStorage(storageKey)
      else {
        ;(store.$patch as (state: Record<string, unknown>) => void)(accepted)
        if (JSON.stringify(accepted) !== JSON.stringify(decoded.state)) writeStorage(storageKey, accepted)
      }
    } else if (decoded.drop) removeStorage(storageKey)
  }

  store.$subscribe((_mutation, state) => {
    writeStorage(storageKey, state)
  }, { detached: true })
}
