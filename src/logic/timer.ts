export type TimerStatus = 'idle' | 'running' | 'paused' | 'done'

export type ColorKey = 'red' | 'blue' | 'yellow'

export const COLOR_KEYS: ColorKey[] = ['red', 'blue', 'yellow']

export type Timer = {
  id: string
  label: string
  durationMs: number
  status: TimerStatus
  endAtMs: number | null
  remainingMs: number
  colorKey: ColorKey
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function clampMs(value: number, max: number): number {
  if (!isFiniteNumber(value) || value < 0) {
    return 0
  }
  if (value > max) {
    return max
  }
  return value
}

export function colorForIndex(index: number): ColorKey {
  const guarded = isFiniteNumber(index) && index >= 0 ? Math.floor(index) : 0
  return COLOR_KEYS[guarded % COLOR_KEYS.length]
}

export function makeTimer(input: {
  id: string
  label: string
  durationMs: number
  colorKey: ColorKey
}): Timer {
  const durationMs = input.durationMs < 0 || !isFiniteNumber(input.durationMs) ? 0 : input.durationMs
  return {
    id: input.id,
    label: input.label,
    durationMs,
    status: 'idle',
    endAtMs: null,
    remainingMs: durationMs,
    colorKey: input.colorKey,
  }
}

export function remainingFor(timer: Timer, now: number): number {
  if (timer.status === 'running' && timer.endAtMs !== null) {
    return clampMs(timer.endAtMs - now, timer.durationMs)
  }
  if (timer.status === 'done') {
    return 0
  }
  return clampMs(timer.remainingMs, timer.durationMs)
}

export function progressFor(timer: Timer, now: number): number {
  if (timer.durationMs <= 0) {
    return 1
  }
  const remaining = remainingFor(timer, now)
  const elapsed = timer.durationMs - remaining
  const ratio = elapsed / timer.durationMs
  if (ratio < 0) {
    return 0
  }
  if (ratio > 1) {
    return 1
  }
  return ratio
}

export function isDone(timer: Timer, now: number): boolean {
  if (timer.status === 'done') {
    return true
  }
  if (timer.status === 'running' && timer.endAtMs !== null) {
    return now >= timer.endAtMs
  }
  return false
}

export function start(timer: Timer, now: number): Timer {
  if (timer.durationMs <= 0) {
    return {
      ...timer,
      status: 'done',
      endAtMs: null,
      remainingMs: 0,
    }
  }
  return {
    ...timer,
    status: 'running',
    endAtMs: now + timer.durationMs,
    remainingMs: timer.durationMs,
  }
}

export function pause(timer: Timer, now: number): Timer {
  if (timer.status !== 'running' || timer.endAtMs === null) {
    return timer
  }
  const remaining = clampMs(timer.endAtMs - now, timer.durationMs)
  if (remaining <= 0) {
    return {
      ...timer,
      status: 'done',
      endAtMs: null,
      remainingMs: 0,
    }
  }
  return {
    ...timer,
    status: 'paused',
    endAtMs: null,
    remainingMs: remaining,
  }
}

export function resume(timer: Timer, now: number): Timer {
  if (timer.status !== 'paused') {
    return timer
  }
  const remaining = clampMs(timer.remainingMs, timer.durationMs)
  if (remaining <= 0) {
    return {
      ...timer,
      status: 'done',
      endAtMs: null,
      remainingMs: 0,
    }
  }
  return {
    ...timer,
    status: 'running',
    endAtMs: now + remaining,
    remainingMs: remaining,
  }
}

export function settle(timer: Timer, now: number): Timer {
  if (timer.status === 'running' && timer.endAtMs !== null && now >= timer.endAtMs) {
    return {
      ...timer,
      status: 'done',
      endAtMs: null,
      remainingMs: 0,
    }
  }
  return timer
}

export function reset(timer: Timer): Timer {
  return {
    ...timer,
    status: 'idle',
    endAtMs: null,
    remainingMs: timer.durationMs,
  }
}
