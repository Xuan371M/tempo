import { useEffect } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAlarms, type UseAlarmsOptions } from './useAlarms'
import { useTimers, type TimersState } from './useTimers'
import { DEFAULT_SETTINGS, type Settings } from './useSettings'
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
let store: Store
let timersLatest: TimersState | null
let clock: { value: number }

function nowFn(): number {
  return clock.value
}

function Harness({
  now,
  settings,
  options,
}: {
  now: number
  settings: Settings
  options: UseAlarmsOptions
}) {
  const timersState = useTimers({ store, now: nowFn })
  useEffect(() => {
    timersLatest = timersState
  })
  useAlarms(timersState, settings, now, options)
  return null
}

beforeEach(() => {
  store = makeStore()
  clock = { value: 10000 }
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

function render(now: number, settings: Settings, options: UseAlarmsOptions) {
  act(() => {
    root.render(<Harness now={now} settings={settings} options={options} />)
  })
}

describe('useAlarms orchestration', () => {
  it('does not throw with the real guarded effects under jsdom', () => {
    expect(() => render(clock.value, DEFAULT_SETTINGS, {})).not.toThrow()
  })

  it('fires the chime and vibrate callbacks when a timer finishes', () => {
    const onChime = vi.fn()
    const onVibrate = vi.fn()
    const options: UseAlarmsOptions = {
      onChime,
      onVibrate,
      onRequestWakeLock: () => undefined,
      onReleaseWakeLock: () => undefined,
    }
    render(10000, DEFAULT_SETTINGS, options)
    let id = ''
    act(() => {
      id = timersLatest?.addTimer({ label: 'Eggs', durationMs: 30000 })?.id ?? ''
    })
    act(() => {
      timersLatest?.startTimer(id)
    })
    clock.value = 50000
    render(clock.value, DEFAULT_SETTINGS, options)
    expect(onChime).toHaveBeenCalledTimes(1)
    expect(onVibrate).toHaveBeenCalledTimes(1)
  })

  it('respects the sound and vibrate settings being off', () => {
    const onChime = vi.fn()
    const onVibrate = vi.fn()
    const silent: Settings = { ...DEFAULT_SETTINGS, sound: false, vibrate: false }
    const options: UseAlarmsOptions = {
      onChime,
      onVibrate,
      onRequestWakeLock: () => undefined,
      onReleaseWakeLock: () => undefined,
    }
    render(10000, silent, options)
    let id = ''
    act(() => {
      id = timersLatest?.addTimer({ label: 'Eggs', durationMs: 30000 })?.id ?? ''
    })
    act(() => {
      timersLatest?.startTimer(id)
    })
    clock.value = 50000
    render(clock.value, silent, options)
    expect(onChime).not.toHaveBeenCalled()
    expect(onVibrate).not.toHaveBeenCalled()
  })

  it('requests a wake lock while a timer runs and releases it when none run', () => {
    const onRequestWakeLock = vi.fn()
    const onReleaseWakeLock = vi.fn()
    const options: UseAlarmsOptions = {
      onChime: () => undefined,
      onVibrate: () => undefined,
      onRequestWakeLock,
      onReleaseWakeLock,
    }
    render(10000, DEFAULT_SETTINGS, options)
    let id = ''
    act(() => {
      id = timersLatest?.addTimer({ label: 'Eggs', durationMs: 30000 })?.id ?? ''
    })
    act(() => {
      timersLatest?.startTimer(id)
    })
    render(10000, DEFAULT_SETTINGS, options)
    expect(onRequestWakeLock).toHaveBeenCalled()
    act(() => {
      timersLatest?.pauseTimer(id)
    })
    render(10000, DEFAULT_SETTINGS, options)
    expect(onReleaseWakeLock).toHaveBeenCalled()
  })
})
