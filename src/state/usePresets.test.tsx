import { useEffect } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { PRESETS_KEY, usePresets, type PresetsState } from './usePresets'
import { BUILT_IN_PRESETS } from '../logic/presets'
import type { Store } from './store'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}

globalThis.IS_REACT_ACT_ENVIRONMENT = true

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
let latest: PresetsState | null
let store: Store

function Probe() {
  const state = usePresets({ store })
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

async function mount() {
  act(() => {
    root.render(<Probe />)
  })
  await act(async () => {
    await Promise.resolve()
  })
}

describe('usePresets defaults', () => {
  it('exposes the built in presets when none are stored', async () => {
    await mount()
    expect(latest?.ready).toBe(true)
    expect(latest?.userPresets.length).toBe(0)
    expect(latest?.presets.length).toBe(BUILT_IN_PRESETS.length)
  })
})

describe('usePresets add and remove', () => {
  it('adds a user preset after the built ins', async () => {
    await mount()
    act(() => {
      latest?.addPreset({ label: 'Cold Brew', durationMs: 7200000, category: 'cooking', colorKey: 'blue' })
    })
    expect(latest?.userPresets.length).toBe(1)
    expect(latest?.presets.length).toBe(BUILT_IN_PRESETS.length + 1)
    expect(latest?.presets[latest.presets.length - 1].label).toBe('Cold Brew')
  })

  it('persists user presets to the store', async () => {
    await mount()
    act(() => {
      latest?.addPreset({ label: 'Plank', durationMs: 60000, category: 'focus', colorKey: 'red' })
    })
    const parsed = JSON.parse(store.getItem(PRESETS_KEY) as string)
    expect(parsed.length).toBe(1)
    expect(parsed[0].label).toBe('Plank')
    expect(parsed[0].builtIn).toBe(false)
  })

  it('removes a user preset by id', async () => {
    await mount()
    let id = ''
    act(() => {
      const preset = latest?.addPreset({
        label: 'Temp',
        durationMs: 30000,
        category: 'cooking',
        colorKey: 'yellow',
      })
      id = preset?.id ?? ''
    })
    act(() => {
      latest?.removePreset(id)
    })
    expect(latest?.userPresets.length).toBe(0)
    expect(latest?.presets.length).toBe(BUILT_IN_PRESETS.length)
  })

  it('clears all user presets', async () => {
    await mount()
    act(() => {
      latest?.addPreset({ label: 'A', durationMs: 30000, category: 'cooking', colorKey: 'red' })
      latest?.addPreset({ label: 'B', durationMs: 60000, category: 'focus', colorKey: 'blue' })
    })
    act(() => {
      latest?.clearUserPresets()
    })
    expect(latest?.userPresets.length).toBe(0)
  })
})

describe('usePresets hydration', () => {
  it('rehydrates user presets from the store and merges them', async () => {
    store.setItem(
      PRESETS_KEY,
      JSON.stringify([
        {
          id: 'u-stored',
          label: 'Stored',
          durationMs: 45000,
          category: 'focus',
          colorKey: 'yellow',
          builtIn: false,
        },
      ]),
    )
    await mount()
    expect(latest?.userPresets.length).toBe(1)
    expect(latest?.presets.length).toBe(BUILT_IN_PRESETS.length + 1)
    expect(latest?.presets.some((p) => p.id === 'u-stored')).toBe(true)
  })

  it('ignores malformed stored presets', async () => {
    store.setItem(PRESETS_KEY, JSON.stringify([{ bad: true }, 5, null]))
    await mount()
    expect(latest?.userPresets.length).toBe(0)
    expect(latest?.presets.length).toBe(BUILT_IN_PRESETS.length)
  })
})
