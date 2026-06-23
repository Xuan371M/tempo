import { useEffect } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SETTINGS_KEY, useSettings, type SettingsState } from './useSettings'
import type { Store } from './store'

function makeStore(): Store {
  const map = new Map<string, string>()
  return {
    getItem: (key) => (map.has(key) ? (map.get(key) as string) : null),
    setItem: (key, value) => {
      map.set(key, value)
    },
    removeItem: (key) => {
      map.delete(key)
    },
  }
}

let container: HTMLDivElement
let root: Root
let latest: SettingsState | null
let store: Store

function Probe() {
  const state = useSettings({ store })
  useEffect(() => {
    latest = state
  })
  return null
}

beforeEach(() => {
  store = makeStore()
  latest = null
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  container.remove()
})

function mount() {
  act(() => {
    root.render(<Probe />)
  })
}

describe('useSettings', () => {
  it('defaults sound, vibrate and keep-awake on and unlocked off', () => {
    mount()
    expect(latest?.settings.sound).toBe(true)
    expect(latest?.settings.vibrate).toBe(true)
    expect(latest?.settings.keepAwake).toBe(true)
    expect(latest?.settings.unlocked).toBe(false)
  })

  it('toggles a flag and persists it', () => {
    mount()
    act(() => {
      latest?.toggleSound()
    })
    expect(latest?.settings.sound).toBe(false)
    const parsed = JSON.parse(store.getItem(SETTINGS_KEY) as string)
    expect(parsed.sound).toBe(false)
  })

  it('sets unlocked through setUnlocked', () => {
    mount()
    act(() => {
      latest?.setUnlocked(true)
    })
    expect(latest?.settings.unlocked).toBe(true)
  })

  it('unlocks and persists through the purchase facade off device', async () => {
    mount()
    expect(latest?.settings.unlocked).toBe(false)
    await act(async () => {
      const result = await latest?.unlockPlus()
      expect(result).toBe('granted')
    })
    expect(latest?.settings.unlocked).toBe(true)
    const parsed = JSON.parse(store.getItem(SETTINGS_KEY) as string)
    expect(parsed.unlocked).toBe(true)
  })

  it('restores and persists through the purchase facade off device', async () => {
    mount()
    await act(async () => {
      const result = await latest?.restorePurchase()
      expect(result).toBe('granted')
    })
    expect(latest?.settings.unlocked).toBe(true)
  })

  it('rehydrates persisted settings on mount', () => {
    store.setItem(
      SETTINGS_KEY,
      JSON.stringify({ sound: false, vibrate: false, keepAwake: false, unlocked: true }),
    )
    mount()
    expect(latest?.settings.sound).toBe(false)
    expect(latest?.settings.vibrate).toBe(false)
    expect(latest?.settings.keepAwake).toBe(false)
    expect(latest?.settings.unlocked).toBe(true)
  })

  it('falls back to defaults for malformed stored settings', () => {
    store.setItem(SETTINGS_KEY, JSON.stringify({ sound: 'yes', unlocked: 1 }))
    mount()
    expect(latest?.settings.sound).toBe(true)
    expect(latest?.settings.unlocked).toBe(false)
  })
})
