import { useEffect } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_TICK_MS, useNow } from './useNow'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}

globalThis.IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root
let latest: number | null

function makeClock(start: number, step: number) {
  let current = start
  return () => {
    const value = current
    current += step
    return value
  }
}

function Probe({ now, intervalMs }: { now: () => number; intervalMs?: number }) {
  const instant = useNow({ now, intervalMs })
  useEffect(() => {
    latest = instant
  })
  return null
}

beforeEach(() => {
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
  vi.useRealTimers()
})

function mount(now: () => number, intervalMs?: number) {
  act(() => {
    root.render(<Probe now={now} intervalMs={intervalMs} />)
  })
}

describe('useNow', () => {
  it('exposes a default tick of 250ms', () => {
    expect(DEFAULT_TICK_MS).toBe(250)
  })

  it('reads the injected initial value once on mount', () => {
    const now = makeClock(5000, 250)
    mount(now)
    expect(latest).toBe(5000)
  })

  it('advances on each interval tick using the injected source', () => {
    vi.useFakeTimers()
    const now = makeClock(0, 250)
    mount(now)
    expect(latest).toBe(0)
    act(() => {
      vi.advanceTimersByTime(250)
    })
    expect(latest).toBe(250)
    act(() => {
      vi.advanceTimersByTime(250)
    })
    expect(latest).toBe(500)
  })

  it('uses a custom interval length', () => {
    vi.useFakeTimers()
    const now = makeClock(100, 40)
    mount(now, 1000)
    expect(latest).toBe(100)
    act(() => {
      vi.advanceTimersByTime(999)
    })
    expect(latest).toBe(100)
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(latest).toBe(140)
  })

  it('clears the interval on unmount', () => {
    vi.useFakeTimers()
    const clearSpy = vi.spyOn(globalThis, 'clearInterval')
    const now = makeClock(0, 250)
    mount(now)
    act(() => {
      root.unmount()
    })
    expect(clearSpy).toHaveBeenCalled()
    clearSpy.mockRestore()
  })

  it('is deterministic for a fixed clock', () => {
    const now = () => 1234567
    mount(now)
    expect(latest).toBe(1234567)
  })
})
