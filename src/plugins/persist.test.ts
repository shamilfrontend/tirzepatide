import { createPinia, defineStore, setActivePinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, nextTick, ref } from 'vue'
import { SCHEMA_VERSION, STORAGE_FAILED_EVENT, decodePersisted, encodePersisted, persistPlugin, preparePersistedState, takeStorageNotice } from './persist'

const useProbeWeights = defineStore('weights', () => {
  const items = ref<unknown[]>([])
  return { items }
})

function memoryStorage(failSet = false) {
  const memory = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (failSet) throw new Error('quota')
      memory.set(key, value)
    },
    removeItem: (key: string) => {
      memory.delete(key)
    },
  })
  return memory
}

afterEach(() => {
  vi.unstubAllGlobals()
})

function bootPinia() {
  const app = createApp({})
  const pinia = createPinia()
  pinia.use(persistPlugin)
  app.use(pinia)
  setActivePinia(pinia)
  return pinia
}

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

describe('persistPlugin', () => {
  it('поднимает проверенный вес и стирает запись, которая не сходится с копией', () => {
    const item = { id: 'w-1', at: '2026-01-05', kg: 90, createdAt: '2026-01-05T06:00:00.000Z' }
    const memory = memoryStorage()
    memory.set('tirzepatide:weights', encodePersisted({ items: [item] }))
    bootPinia()
    expect(useProbeWeights().items).toEqual([item])

    memory.set('tirzepatide:weights', JSON.stringify({
      version: 1,
      state: { items: [{ id: 'w', at: 'нет', kg: 1, createdAt: 'x' }] },
    }))
    bootPinia()
    expect(useProbeWeights().items).toEqual([])
    expect(memory.has('tirzepatide:weights')).toBe(false)
  })

  it('сообщает о сбое записи один раз', async () => {
    memoryStorage(true)
    const events: string[] = []
    vi.stubGlobal('window', {
      dispatchEvent: (event: Event) => {
        events.push(event.type)
        return true
      },
    })
    bootPinia()
    const weights = useProbeWeights()
    weights.items = [{ id: 'a' }]
    weights.items = [{ id: 'b' }]
    await nextTick()
    expect(events).toEqual([STORAGE_FAILED_EVENT])
    expect(takeStorageNotice()).toBe(true)
    expect(takeStorageNotice()).toBe(false)
  })
})
