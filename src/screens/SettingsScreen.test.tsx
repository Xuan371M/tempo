import { useEffect } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import SettingsScreen from './SettingsScreen'
import { useSettings, type SettingsState } from '../state/useSettings'
import type { Store } from '../state/store'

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
let store: Store
let latest: SettingsState | null

function Harness() {
  const state = useSettings({ store })
  useEffect(() => {
    latest = state
  })
  return <SettingsScreen settingsState={state} />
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

function render() {
  act(() => {
    root.render(<Harness />)
  })
}

async function settle() {
  await act(async () => {
    await Promise.resolve()
  })
}

function clickSwitch(label: string) {
  const node = Array.from(container.querySelectorAll('button')).find(
    (item) => item.getAttribute('aria-label') === label,
  )
  act(() => {
    node?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
}

describe('SettingsScreen', () => {
  it('renders sound, vibrate and keep-awake switches', () => {
    render()
    const switches = container.querySelectorAll('.switch')
    expect(switches.length).toBe(3)
  })

  it('toggles the sound switch and reflects the new state', () => {
    render()
    expect(latest?.settings.sound).toBe(true)
    clickSwitch('Sound')
    expect(latest?.settings.sound).toBe(false)
    const soundSwitch = Array.from(container.querySelectorAll('button')).find(
      (item) => item.getAttribute('aria-label') === 'Sound',
    )
    expect(soundSwitch?.getAttribute('aria-checked')).toBe('false')
  })

  it('shows the Tempo Plus unlock button and the foreground note', () => {
    render()
    expect(container.querySelector('.plus-button')).not.toBeNull()
    expect(container.querySelector('.restore-button')).not.toBeNull()
    expect(container.textContent).toContain('Timers run while Tempo is open.')
    expect(container.textContent).toContain('No account')
  })

  it('marks Plus active after unlocking', async () => {
    render()
    expect(latest?.settings.unlocked).toBe(false)
    clickButton('.plus-button')
    await settle()
    expect(latest?.settings.unlocked).toBe(true)
    expect(container.querySelector('.plus-active')).not.toBeNull()
  })

  it('marks Plus active after restoring', async () => {
    render()
    expect(latest?.settings.unlocked).toBe(false)
    clickButton('.restore-button')
    await settle()
    expect(latest?.settings.unlocked).toBe(true)
    expect(container.querySelector('.plus-active')).not.toBeNull()
  })
})

function clickButton(selector: string) {
  const node = container.querySelector(selector) as HTMLButtonElement | null
  act(() => {
    node?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
}
