import { useEffect } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import PresetsScreen from './PresetsScreen'
import { usePresets, type PresetsState } from '../state/usePresets'
import { useTimers, type TimersState } from '../state/useTimers'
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
let presetsStore: Store
let timersStore: Store
let timersLatest: TimersState | null
let clock: { value: number }

function nowFn(): number {
  return clock.value
}

function Harness({ now }: { now: number }) {
  const presetsState: PresetsState = usePresets({ store: presetsStore })
  const timersState = useTimers({ store: timersStore, now: nowFn })
  useEffect(() => {
    timersLatest = timersState
  })
  return <PresetsScreen presetsState={presetsState} timersState={timersState} now={now} />
}

beforeEach(() => {
  presetsStore = makeStore()
  timersStore = makeStore()
  clock = { value: 0 }
  timersLatest = null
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

function render(now: number) {
  act(() => {
    root.render(<Harness now={now} />)
  })
}

function clickLabelStartsWith(prefix: string) {
  const node = Array.from(container.querySelectorAll('button')).find((item) =>
    (item.getAttribute('aria-label') ?? '').startsWith(prefix),
  )
  act(() => {
    node?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
}

function typeInto(selector: string, value: string) {
  const input = container.querySelector(selector) as HTMLInputElement
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set
  setter?.call(input, value)
  act(() => {
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

function clickButtonByClass(selector: string) {
  const node = container.querySelector(selector) as HTMLButtonElement | null
  act(() => {
    node?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
}

describe('PresetsScreen', () => {
  it('renders built-in preset chips for cooking and focus', () => {
    render(0)
    const chips = container.querySelectorAll('.preset-chip')
    expect(chips.length).toBeGreaterThanOrEqual(7)
  })

  it('creates and starts a timer when a preset chip is tapped', () => {
    render(0)
    clickLabelStartsWith('Start Eggs')
    expect(timersLatest?.timers.length).toBe(1)
    expect(timersLatest?.timers[0].label).toBe('Eggs')
    expect(timersLatest?.timers[0].status).toBe('running')
    expect(timersLatest?.timers[0].durationMs).toBe(360000)
  })

  it('shows the round indicator for the current work segment of a started interval', () => {
    clock.value = 0
    render(0)
    typeInto('.interval-work', '30')
    typeInto('.interval-rest', '15')
    typeInto('.interval-rounds', '8')
    clickButtonByClass('.interval-start')
    clock.value = 10000
    render(clock.value)
    const indicator = container.querySelector('.round-indicator')
    expect(indicator).not.toBeNull()
    expect(indicator?.getAttribute('data-phase')).toBe('work')
    expect(container.querySelector('.round-phase')?.textContent).toBe('Work')
    expect(container.querySelector('.round-count')?.textContent).toContain('1 / 8')
  })

  it('advances the round indicator into the rest segment', () => {
    clock.value = 0
    render(0)
    typeInto('.interval-work', '30')
    typeInto('.interval-rest', '15')
    typeInto('.interval-rounds', '8')
    clickButtonByClass('.interval-start')
    clock.value = 35000
    render(clock.value)
    const indicator = container.querySelector('.round-indicator')
    expect(indicator?.getAttribute('data-phase')).toBe('rest')
    expect(container.querySelector('.round-phase')?.textContent).toBe('Rest')
  })
})
