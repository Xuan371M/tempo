import { describe, expect, it } from 'vitest'
import {
  colorForIndex,
  isDone,
  makeTimer,
  pause,
  progressFor,
  remainingFor,
  reset,
  resume,
  settle,
  start,
  type Timer,
} from './timer'

function idle(durationMs: number): Timer {
  return makeTimer({ id: 't1', label: 'Eggs', durationMs, colorKey: 'red' })
}

describe('makeTimer', () => {
  it('creates an idle timer with full remaining', () => {
    const timer = idle(360000)
    expect(timer.status).toBe('idle')
    expect(timer.endAtMs).toBe(null)
    expect(timer.remainingMs).toBe(360000)
    expect(timer.durationMs).toBe(360000)
    expect(timer.colorKey).toBe('red')
  })

  it('guards negative durations to zero', () => {
    const timer = makeTimer({ id: 'x', label: 'X', durationMs: -100, colorKey: 'blue' })
    expect(timer.durationMs).toBe(0)
    expect(timer.remainingMs).toBe(0)
  })
})

describe('colorForIndex', () => {
  it('rotates red blue yellow', () => {
    expect(colorForIndex(0)).toBe('red')
    expect(colorForIndex(1)).toBe('blue')
    expect(colorForIndex(2)).toBe('yellow')
    expect(colorForIndex(3)).toBe('red')
  })

  it('guards negative and fractional input', () => {
    expect(colorForIndex(-1)).toBe('red')
    expect(colorForIndex(4.7)).toBe('blue')
  })
})

describe('remainingFor idle', () => {
  it('returns full duration regardless of now', () => {
    const timer = idle(360000)
    expect(remainingFor(timer, 0)).toBe(360000)
    expect(remainingFor(timer, 999999)).toBe(360000)
  })
})

describe('remainingFor running', () => {
  it('computes endAtMs minus now', () => {
    const timer = start(idle(360000), 1000)
    expect(remainingFor(timer, 1000)).toBe(360000)
    expect(remainingFor(timer, 61000)).toBe(300000)
    expect(remainingFor(timer, 360000)).toBe(1000)
  })

  it('clamps at zero when now passes the end', () => {
    const timer = start(idle(60000), 1000)
    expect(remainingFor(timer, 61000)).toBe(0)
    expect(remainingFor(timer, 999999)).toBe(0)
  })

  it('clamps to duration if now precedes the start', () => {
    const timer = start(idle(60000), 5000)
    expect(remainingFor(timer, 0)).toBe(60000)
  })
})

describe('remainingFor paused', () => {
  it('returns the frozen remaining independent of now', () => {
    const running = start(idle(360000), 1000)
    const paused = pause(running, 61000)
    expect(paused.status).toBe('paused')
    expect(remainingFor(paused, 1000000)).toBe(300000)
    expect(remainingFor(paused, 0)).toBe(300000)
  })
})

describe('remainingFor done', () => {
  it('always returns zero', () => {
    const done: Timer = { ...idle(60000), status: 'done', remainingMs: 0, endAtMs: null }
    expect(remainingFor(done, 0)).toBe(0)
    expect(remainingFor(done, 999999)).toBe(0)
  })
})

describe('progressFor', () => {
  it('is zero at the start of a running timer', () => {
    const timer = start(idle(100000), 0)
    expect(progressFor(timer, 0)).toBe(0)
  })

  it('is one half at the midpoint', () => {
    const timer = start(idle(100000), 0)
    expect(progressFor(timer, 50000)).toBeCloseTo(0.5, 6)
  })

  it('is one at and beyond the end', () => {
    const timer = start(idle(100000), 0)
    expect(progressFor(timer, 100000)).toBe(1)
    expect(progressFor(timer, 200000)).toBe(1)
  })

  it('is zero for an idle timer', () => {
    expect(progressFor(idle(100000), 999999)).toBe(0)
  })

  it('is one for a done timer', () => {
    const done: Timer = { ...idle(100000), status: 'done', remainingMs: 0, endAtMs: null }
    expect(progressFor(done, 0)).toBe(1)
  })

  it('reflects paused remaining', () => {
    const paused = pause(start(idle(100000), 0), 25000)
    expect(progressFor(paused, 999999)).toBeCloseTo(0.25, 6)
  })

  it('treats a zero duration timer as complete', () => {
    const timer = makeTimer({ id: 'z', label: 'Z', durationMs: 0, colorKey: 'red' })
    expect(progressFor(timer, 0)).toBe(1)
  })
})

describe('isDone', () => {
  it('is false for idle', () => {
    expect(isDone(idle(60000), 999999)).toBe(false)
  })

  it('is false for a running timer before the end', () => {
    const timer = start(idle(60000), 1000)
    expect(isDone(timer, 60000)).toBe(false)
  })

  it('is true for a running timer at the end boundary', () => {
    const timer = start(idle(60000), 1000)
    expect(isDone(timer, 61000)).toBe(true)
  })

  it('is true for a running timer past the end', () => {
    const timer = start(idle(60000), 1000)
    expect(isDone(timer, 120000)).toBe(true)
  })

  it('is true for a done timer', () => {
    const done: Timer = { ...idle(60000), status: 'done', remainingMs: 0, endAtMs: null }
    expect(isDone(done, 0)).toBe(true)
  })

  it('is false for a paused timer', () => {
    const paused = pause(start(idle(60000), 1000), 31000)
    expect(isDone(paused, 999999)).toBe(false)
  })
})

describe('start transition', () => {
  it('sets endAtMs to now plus duration', () => {
    const timer = start(idle(360000), 1000)
    expect(timer.status).toBe('running')
    expect(timer.endAtMs).toBe(361000)
    expect(timer.remainingMs).toBe(360000)
  })

  it('returns a new object and leaves the original untouched', () => {
    const original = idle(360000)
    const started = start(original, 1000)
    expect(started).not.toBe(original)
    expect(original.status).toBe('idle')
    expect(original.endAtMs).toBe(null)
  })

  it('marks a zero duration timer done immediately', () => {
    const timer = makeTimer({ id: 'z', label: 'Z', durationMs: 0, colorKey: 'red' })
    const started = start(timer, 1000)
    expect(started.status).toBe('done')
    expect(started.endAtMs).toBe(null)
    expect(started.remainingMs).toBe(0)
  })
})

describe('pause transition', () => {
  it('freezes the remaining and clears endAtMs', () => {
    const running = start(idle(360000), 1000)
    const paused = pause(running, 121000)
    expect(paused.status).toBe('paused')
    expect(paused.endAtMs).toBe(null)
    expect(paused.remainingMs).toBe(240000)
  })

  it('marks done when paused at or after the end', () => {
    const running = start(idle(60000), 1000)
    const paused = pause(running, 61000)
    expect(paused.status).toBe('done')
    expect(paused.remainingMs).toBe(0)
  })

  it('is a no op for a non running timer', () => {
    const timer = idle(60000)
    expect(pause(timer, 5000)).toBe(timer)
  })
})

describe('resume transition', () => {
  it('recomputes endAtMs from the frozen remaining and the new now', () => {
    const running = start(idle(360000), 1000)
    const paused = pause(running, 121000)
    const resumed = resume(paused, 500000)
    expect(resumed.status).toBe('running')
    expect(resumed.endAtMs).toBe(740000)
    expect(resumed.remainingMs).toBe(240000)
  })

  it('keeps the same remaining across a pause and resume cycle', () => {
    const running = start(idle(300000), 0)
    const paused = pause(running, 90000)
    const resumed = resume(paused, 1000000)
    expect(remainingFor(resumed, 1000000)).toBe(210000)
    expect(remainingFor(resumed, 1210000)).toBe(0)
  })

  it('is a no op for a non paused timer', () => {
    const running = start(idle(60000), 1000)
    expect(resume(running, 5000)).toBe(running)
  })
})

describe('reset transition', () => {
  it('returns the timer to idle with full remaining', () => {
    const running = start(idle(360000), 1000)
    const advanced = pause(running, 200000)
    const back = reset(advanced)
    expect(back.status).toBe('idle')
    expect(back.endAtMs).toBe(null)
    expect(back.remainingMs).toBe(360000)
  })

  it('resets a done timer back to idle', () => {
    const done: Timer = { ...idle(60000), status: 'done', remainingMs: 0, endAtMs: null }
    const back = reset(done)
    expect(back.status).toBe('idle')
    expect(back.remainingMs).toBe(60000)
  })
})

describe('settle transition', () => {
  it('converts an expired running timer to done', () => {
    const running = start(idle(60000), 1000)
    const settled = settle(running, 61000)
    expect(settled.status).toBe('done')
    expect(settled.remainingMs).toBe(0)
    expect(settled.endAtMs).toBe(null)
  })

  it('leaves a still running timer unchanged', () => {
    const running = start(idle(60000), 1000)
    expect(settle(running, 30000)).toBe(running)
  })

  it('leaves a paused timer unchanged', () => {
    const paused = pause(start(idle(60000), 1000), 31000)
    expect(settle(paused, 999999)).toBe(paused)
  })
})

describe('start pause resume reset full cycle', () => {
  it('keeps math consistent through a whole lifecycle', () => {
    let timer = idle(600000)
    timer = start(timer, 10000)
    expect(remainingFor(timer, 10000)).toBe(600000)
    timer = pause(timer, 130000)
    expect(remainingFor(timer, 9999999)).toBe(480000)
    timer = resume(timer, 200000)
    expect(timer.endAtMs).toBe(680000)
    expect(isDone(timer, 680000)).toBe(true)
    timer = reset(timer)
    expect(timer.status).toBe('idle')
    expect(remainingFor(timer, 0)).toBe(600000)
  })
})
