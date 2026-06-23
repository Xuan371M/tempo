import { useCallback, useMemo, useRef, useState } from 'react'
import {
  colorForIndex,
  isDone,
  makeTimer,
  pause as pauseTimer,
  reset as resetTimer,
  resume as resumeTimer,
  settle as settleTimer,
  start as startTimer,
  type ColorKey,
  type Timer,
  type TimerStatus,
} from '../logic/timer'
import { activeStore, readJson, writeJson, type Store } from './store'

export const TIMERS_KEY = 'tempo.timers'

export type NowFn = () => number

let counter = 0

function defaultNow(): number {
  return Date.now()
}

function makeId(at: number): string {
  counter += 1
  return 'timer-' + String(at) + '-' + String(counter)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isStatus(value: unknown): value is TimerStatus {
  return value === 'idle' || value === 'running' || value === 'paused' || value === 'done'
}

function isColorKey(value: unknown): value is ColorKey {
  return value === 'red' || value === 'blue' || value === 'yellow'
}

function sanitizeTimer(value: Partial<Timer> | null): Timer | null {
  if (value === null || typeof value !== 'object') {
    return null
  }
  if (typeof value.id !== 'string' || typeof value.label !== 'string') {
    return null
  }
  if (!isFiniteNumber(value.durationMs) || value.durationMs < 0) {
    return null
  }
  const status = isStatus(value.status) ? value.status : 'idle'
  const endAtMs = isFiniteNumber(value.endAtMs) ? value.endAtMs : null
  const remainingMs = isFiniteNumber(value.remainingMs) ? value.remainingMs : value.durationMs
  return {
    id: value.id,
    label: value.label,
    durationMs: value.durationMs,
    status,
    endAtMs: status === 'running' ? endAtMs : null,
    remainingMs: remainingMs < 0 ? 0 : remainingMs,
    colorKey: isColorKey(value.colorKey) ? value.colorKey : 'red',
  }
}

function sanitizeTimers(value: unknown): Timer[] {
  if (!Array.isArray(value)) {
    return []
  }
  const result: Timer[] = []
  for (const entry of value) {
    const timer = sanitizeTimer(entry as Partial<Timer>)
    if (timer !== null) {
      result.push(timer)
    }
  }
  return result
}

export type AddTimerInput = {
  label: string
  durationMs: number
  colorKey?: ColorKey
}

export type TimersState = {
  ready: boolean
  timers: Timer[]
  now: NowFn
  addTimer: (input: AddTimerInput) => Timer
  removeTimer: (id: string) => void
  startTimer: (id: string) => void
  pauseTimer: (id: string) => void
  resumeTimer: (id: string) => void
  resetTimer: (id: string) => void
  clearTimers: () => void
  refresh: () => string[]
}

export type UseTimersOptions = {
  store?: Store
  now?: NowFn
}

export function useTimers(options: UseTimersOptions = {}): TimersState {
  const store = useMemo(() => activeStore(options.store), [options.store])
  const now = options.now ?? defaultNow

  const [timers, setTimers] = useState<Timer[]>(() =>
    sanitizeTimers(store ? readJson<unknown>(store, TIMERS_KEY) : null),
  )

  const doneIds = useRef<Set<string>>(
    new Set(timers.filter((timer) => timer.status === 'done').map((timer) => timer.id)),
  )

  const persist = useCallback(
    (update: (current: Timer[]) => Timer[]) => {
      setTimers((current) => {
        const next = update(current)
        if (store) {
          writeJson(store, TIMERS_KEY, next)
        }
        return next
      })
    },
    [store],
  )

  const addTimer = useCallback(
    (input: AddTimerInput): Timer => {
      const at = now()
      const timer = makeTimer({
        id: makeId(at),
        label: input.label,
        durationMs: input.durationMs,
        colorKey: input.colorKey ?? colorForIndex(counter),
      })
      persist((current) => [...current, timer])
      return timer
    },
    [now, persist],
  )

  const removeTimer = useCallback(
    (id: string) => {
      doneIds.current.delete(id)
      persist((current) => current.filter((timer) => timer.id !== id))
    },
    [persist],
  )

  const mutate = useCallback(
    (id: string, fn: (timer: Timer) => Timer) => {
      persist((current) => current.map((timer) => (timer.id === id ? fn(timer) : timer)))
    },
    [persist],
  )

  const startById = useCallback(
    (id: string) => {
      doneIds.current.delete(id)
      const at = now()
      mutate(id, (timer) => startTimer(timer, at))
    },
    [mutate, now],
  )

  const pauseById = useCallback(
    (id: string) => {
      const at = now()
      mutate(id, (timer) => pauseTimer(timer, at))
    },
    [mutate, now],
  )

  const resumeById = useCallback(
    (id: string) => {
      const at = now()
      mutate(id, (timer) => resumeTimer(timer, at))
    },
    [mutate, now],
  )

  const resetById = useCallback(
    (id: string) => {
      doneIds.current.delete(id)
      mutate(id, (timer) => resetTimer(timer))
    },
    [mutate],
  )

  const clearTimers = useCallback(() => {
    doneIds.current.clear()
    persist(() => [])
  }, [persist])

  const refresh = useCallback((): string[] => {
    const at = now()
    const justFinished: string[] = []
    persist((current) => {
      let changed = false
      const next = current.map((timer) => {
        const settled = settleTimer(timer, at)
        if (settled !== timer) {
          changed = true
        }
        if (isDone(settled, at) && !doneIds.current.has(settled.id)) {
          doneIds.current.add(settled.id)
          justFinished.push(settled.id)
        }
        return settled
      })
      return changed ? next : current
    })
    return justFinished
  }, [now, persist])

  return {
    ready: true,
    timers,
    now,
    addTimer,
    removeTimer,
    startTimer: startById,
    pauseTimer: pauseById,
    resumeTimer: resumeById,
    resetTimer: resetById,
    clearTimers,
    refresh,
  }
}
