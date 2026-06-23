import { useEffect } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { TIMERS_KEY, useTimers, type TimersState } from './useTimers'
import { remainingFor } from '../logic/timer'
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
let latest: TimersState | null
let store: Store
let clock: { value: number }

function nowFn(): number {
  return clock.value
}

function Probe() {
  const state = useTimers({ store, now: nowFn })
  useEffect(() => {
    latest = state
  })
  return null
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

async function mount() {
  act(() => {
    root.render(<Probe />)
  })
  await act(async () => {
    await Promise.resolve()
  })
}

function firstTimer() {
  return latest?.timers[0]
}

describe('useTimers add and remove', () => {
  it('starts empty and ready', async () => {
    await mount()
    expect(latest?.ready).toBe(true)
    expect(latest?.timers.length).toBe(0)
  })

  it('adds an idle timer with the given duration', async () => {
    await mount()
    act(() => {
      latest?.addTimer({ label: 'Eggs', durationMs: 360000 })
    })
    expect(latest?.timers.length).toBe(1)
    expect(firstTimer()?.label).toBe('Eggs')
    expect(firstTimer()?.durationMs).toBe(360000)
    expect(firstTimer()?.status).toBe('idle')
  })

  it('honors an explicit color key', async () => {
    await mount()
    act(() => {
      latest?.addTimer({ label: 'Blue', durationMs: 60000, colorKey: 'blue' })
    })
    expect(firstTimer()?.colorKey).toBe('blue')
  })

  it('removes a timer by id', async () => {
    await mount()
    let id = ''
    act(() => {
      const timer = latest?.addTimer({ label: 'Eggs', durationMs: 360000 })
      id = timer?.id ?? ''
    })
    act(() => {
      latest?.removeTimer(id)
    })
    expect(latest?.timers.length).toBe(0)
  })

  it('clears all timers', async () => {
    await mount()
    act(() => {
      latest?.addTimer({ label: 'A', durationMs: 60000 })
      latest?.addTimer({ label: 'B', durationMs: 120000 })
    })
    act(() => {
      latest?.clearTimers()
    })
    expect(latest?.timers.length).toBe(0)
  })
})

describe('useTimers start pause resume reset with injected now', () => {
  async function addOne(durationMs: number): Promise<string> {
    let id = ''
    act(() => {
      const timer = latest?.addTimer({ label: 'Timer', durationMs })
      id = timer?.id ?? ''
    })
    return id
  }

  it('start stamps endAtMs from the injected clock', async () => {
    await mount()
    const id = await addOne(360000)
    clock.value = 20000
    act(() => {
      latest?.startTimer(id)
    })
    expect(firstTimer()?.status).toBe('running')
    expect(firstTimer()?.endAtMs).toBe(380000)
  })

  it('pause freezes remaining at the injected now', async () => {
    await mount()
    const id = await addOne(360000)
    clock.value = 20000
    act(() => {
      latest?.startTimer(id)
    })
    clock.value = 80000
    act(() => {
      latest?.pauseTimer(id)
    })
    expect(firstTimer()?.status).toBe('paused')
    expect(firstTimer()?.remainingMs).toBe(300000)
    expect(firstTimer()?.endAtMs).toBe(null)
  })

  it('resume recomputes endAtMs from the new now and frozen remaining', async () => {
    await mount()
    const id = await addOne(360000)
    clock.value = 20000
    act(() => {
      latest?.startTimer(id)
    })
    clock.value = 80000
    act(() => {
      latest?.pauseTimer(id)
    })
    clock.value = 200000
    act(() => {
      latest?.resumeTimer(id)
    })
    expect(firstTimer()?.status).toBe('running')
    expect(firstTimer()?.endAtMs).toBe(500000)
    const timer = firstTimer()
    expect(timer ? remainingFor(timer, 200000) : null).toBe(300000)
  })

  it('reset returns a timer to idle with full remaining', async () => {
    await mount()
    const id = await addOne(360000)
    clock.value = 20000
    act(() => {
      latest?.startTimer(id)
    })
    act(() => {
      latest?.resetTimer(id)
    })
    expect(firstTimer()?.status).toBe('idle')
    expect(firstTimer()?.remainingMs).toBe(360000)
    expect(firstTimer()?.endAtMs).toBe(null)
  })
})

describe('useTimers persistence round trip', () => {
  it('persists added timers to the store', async () => {
    await mount()
    act(() => {
      latest?.addTimer({ label: 'Eggs', durationMs: 360000 })
    })
    const raw = store.getItem(TIMERS_KEY)
    const parsed = JSON.parse(raw as string)
    expect(parsed.length).toBe(1)
    expect(parsed[0].durationMs).toBe(360000)
  })

  it('persists running state with endAtMs', async () => {
    await mount()
    let id = ''
    act(() => {
      const timer = latest?.addTimer({ label: 'Eggs', durationMs: 360000 })
      id = timer?.id ?? ''
    })
    clock.value = 25000
    act(() => {
      latest?.startTimer(id)
    })
    const parsed = JSON.parse(store.getItem(TIMERS_KEY) as string)
    expect(parsed[0].status).toBe('running')
    expect(parsed[0].endAtMs).toBe(385000)
  })

  it('rehydrates timers from the store on mount', async () => {
    store.setItem(
      TIMERS_KEY,
      JSON.stringify([
        {
          id: 'a',
          label: 'Stored',
          durationMs: 120000,
          status: 'idle',
          endAtMs: null,
          remainingMs: 120000,
          colorKey: 'yellow',
        },
      ]),
    )
    await mount()
    expect(latest?.timers.length).toBe(1)
    expect(firstTimer()?.label).toBe('Stored')
    expect(firstTimer()?.colorKey).toBe('yellow')
  })

  it('ignores malformed stored entries', async () => {
    store.setItem(TIMERS_KEY, JSON.stringify([{ nope: true }, 7, null]))
    await mount()
    expect(latest?.timers.length).toBe(0)
  })

  it('drops a stale endAtMs when the stored status is not running', async () => {
    store.setItem(
      TIMERS_KEY,
      JSON.stringify([
        {
          id: 'p',
          label: 'Paused',
          durationMs: 120000,
          status: 'paused',
          endAtMs: 999999,
          remainingMs: 60000,
          colorKey: 'red',
        },
      ]),
    )
    await mount()
    expect(firstTimer()?.endAtMs).toBe(null)
    expect(firstTimer()?.remainingMs).toBe(60000)
  })
})

describe('useTimers done detection via refresh', () => {
  async function addAndStart(durationMs: number, startAt: number): Promise<string> {
    let id = ''
    act(() => {
      const timer = latest?.addTimer({ label: 'Timer', durationMs })
      id = timer?.id ?? ''
    })
    clock.value = startAt
    act(() => {
      latest?.startTimer(id)
    })
    return id
  }

  it('returns no finished ids while a timer is still running', async () => {
    await mount()
    await addAndStart(60000, 10000)
    clock.value = 40000
    let finished: string[] = []
    act(() => {
      finished = latest?.refresh() ?? []
    })
    expect(finished).toEqual([])
    expect(firstTimer()?.status).toBe('running')
  })

  it('reports a timer that just transitioned to done', async () => {
    await mount()
    const id = await addAndStart(60000, 10000)
    clock.value = 70000
    let finished: string[] = []
    act(() => {
      finished = latest?.refresh() ?? []
    })
    expect(finished).toEqual([id])
    expect(firstTimer()?.status).toBe('done')
    expect(firstTimer()?.remainingMs).toBe(0)
  })

  it('does not report the same done timer twice', async () => {
    await mount()
    await addAndStart(60000, 10000)
    clock.value = 70000
    act(() => {
      latest?.refresh()
    })
    let second: string[] = []
    clock.value = 90000
    act(() => {
      second = latest?.refresh() ?? []
    })
    expect(second).toEqual([])
  })

  it('reports two finished timers when both expire', async () => {
    await mount()
    let idA = ''
    let idB = ''
    act(() => {
      idA = latest?.addTimer({ label: 'A', durationMs: 30000 })?.id ?? ''
      idB = latest?.addTimer({ label: 'B', durationMs: 50000 })?.id ?? ''
    })
    clock.value = 10000
    act(() => {
      latest?.startTimer(idA)
      latest?.startTimer(idB)
    })
    clock.value = 70000
    let finished: string[] = []
    act(() => {
      finished = latest?.refresh() ?? []
    })
    expect(finished.length).toBe(2)
    expect(finished).toContain(idA)
    expect(finished).toContain(idB)
  })

  it('can re alarm after a reset and restart', async () => {
    await mount()
    const id = await addAndStart(60000, 10000)
    clock.value = 70000
    act(() => {
      latest?.refresh()
    })
    act(() => {
      latest?.resetTimer(id)
    })
    clock.value = 100000
    act(() => {
      latest?.startTimer(id)
    })
    clock.value = 170000
    let finished: string[] = []
    act(() => {
      finished = latest?.refresh() ?? []
    })
    expect(finished).toEqual([id])
  })
})
