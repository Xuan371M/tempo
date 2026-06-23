import { useEffect } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import TimersScreen from './TimersScreen'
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
let store: Store
let latest: TimersState | null
let clock: { value: number }

function nowFn(): number {
  return clock.value
}

function Harness({ now }: { now: number }) {
  const state = useTimers({ store, now: nowFn })
  useEffect(() => {
    latest = state
  })
  return <TimersScreen timersState={state} now={now} />
}

beforeEach(() => {
  store = makeStore()
  clock = { value: 10000 }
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

function render(now: number) {
  act(() => {
    root.render(<Harness now={now} />)
  })
}

function click(selector: string) {
  const node = container.querySelector(selector) as HTMLButtonElement | null
  act(() => {
    node?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
}

function clickLabel(label: string) {
  const node = Array.from(container.querySelectorAll('button')).find(
    (item) => item.getAttribute('aria-label') === label,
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

describe('TimersScreen', () => {
  it('renders the add-timer affordance and an empty note', () => {
    render(clock.value)
    expect(container.querySelector('.add-timer')).not.toBeNull()
    expect(container.querySelector('.screen-empty')).not.toBeNull()
  })

  it('opens the duration picker when add-timer is tapped', () => {
    render(clock.value)
    expect(container.querySelector('.duration-input')).toBeNull()
    click('.add-timer')
    expect(container.querySelector('.duration-input')).not.toBeNull()
    expect(container.querySelector('.minutes-input')).not.toBeNull()
    expect(container.querySelector('.seconds-input')).not.toBeNull()
  })

  it('creates and starts a timer that shows the right dial digits', () => {
    clock.value = 10000
    render(clock.value)
    click('.add-timer')
    typeInto('.minutes-input', '6')
    typeInto('.seconds-input', '0')
    click('.sheet-confirm')
    expect(latest?.timers.length).toBe(1)
    expect(latest?.timers[0].status).toBe('running')
    render(clock.value)
    expect(container.querySelector('.timer-dial')).not.toBeNull()
    expect(container.querySelector('.dial-digits')?.textContent).toBe('6:00')
  })

  it('counts down as the injected now advances', () => {
    clock.value = 10000
    render(clock.value)
    click('.add-timer')
    typeInto('.minutes-input', '6')
    typeInto('.seconds-input', '0')
    click('.sheet-confirm')
    clock.value = 130000
    render(clock.value)
    expect(container.querySelector('.dial-digits')?.textContent).toBe('4:00')
  })

  it('pauses a running timer through the controls', () => {
    clock.value = 10000
    render(clock.value)
    click('.add-timer')
    typeInto('.minutes-input', '6')
    click('.sheet-confirm')
    render(clock.value)
    clickLabel('Pause Timer')
    expect(latest?.timers[0].status).toBe('paused')
  })

  it('removes a timer through the controls', () => {
    clock.value = 10000
    render(clock.value)
    click('.add-timer')
    typeInto('.minutes-input', '6')
    typeInto('.seconds-input', '0')
    typeInto('.name-input', 'Pasta')
    click('.sheet-confirm')
    render(clock.value)
    clickLabel('Remove Pasta')
    expect(latest?.timers.length).toBe(0)
  })
})
