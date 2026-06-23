import { describe, expect, it } from 'vitest'
import {
  buildSequence,
  currentSegment,
  DEFAULT_INTERVAL_CONFIG,
  type IntervalConfig,
} from './intervals'

function config(overrides: Partial<IntervalConfig>): IntervalConfig {
  return { ...DEFAULT_INTERVAL_CONFIG, ...overrides }
}

describe('buildSequence shape', () => {
  it('builds work rest pairs without a trailing rest by default', () => {
    const sequence = buildSequence(config({ workMs: 30000, restMs: 15000, rounds: 3 }))
    expect(sequence.segments.map((s) => s.phase)).toEqual([
      'work',
      'rest',
      'work',
      'rest',
      'work',
    ])
    expect(sequence.totalMs).toBe(30000 * 3 + 15000 * 2)
  })

  it('includes the trailing rest when requested', () => {
    const sequence = buildSequence(
      config({ workMs: 30000, restMs: 15000, rounds: 2, trailingRest: true }),
    )
    expect(sequence.segments.map((s) => s.phase)).toEqual(['work', 'rest', 'work', 'rest'])
    expect(sequence.totalMs).toBe(30000 * 2 + 15000 * 2)
  })

  it('wraps rounds in warmup and cooldown', () => {
    const sequence = buildSequence(
      config({ warmupMs: 10000, workMs: 20000, restMs: 5000, rounds: 2, cooldownMs: 8000 }),
    )
    expect(sequence.segments.map((s) => s.phase)).toEqual([
      'warmup',
      'work',
      'rest',
      'work',
      'cooldown',
    ])
    expect(sequence.totalMs).toBe(10000 + 20000 + 5000 + 20000 + 8000)
  })

  it('omits zero length phases', () => {
    const sequence = buildSequence(
      config({ warmupMs: 0, workMs: 20000, restMs: 0, rounds: 2, cooldownMs: 0 }),
    )
    expect(sequence.segments.map((s) => s.phase)).toEqual(['work', 'work'])
  })

  it('produces an empty sequence for zero rounds and no warmup or cooldown', () => {
    const sequence = buildSequence(config({ rounds: 0 }))
    expect(sequence.segments.length).toBe(0)
    expect(sequence.totalMs).toBe(0)
  })

  it('numbers rounds on work and rest segments', () => {
    const sequence = buildSequence(config({ workMs: 10000, restMs: 5000, rounds: 2 }))
    expect(sequence.segments[0].round).toBe(1)
    expect(sequence.segments[1].round).toBe(1)
    expect(sequence.segments[2].round).toBe(2)
  })

  it('assigns contiguous start and end offsets', () => {
    const sequence = buildSequence(config({ workMs: 10000, restMs: 5000, rounds: 2 }))
    expect(sequence.segments[0].startMs).toBe(0)
    expect(sequence.segments[0].endMs).toBe(10000)
    expect(sequence.segments[1].startMs).toBe(10000)
    expect(sequence.segments[1].endMs).toBe(15000)
    expect(sequence.segments[2].startMs).toBe(15000)
    expect(sequence.segments[2].endMs).toBe(25000)
  })
})

describe('currentSegment within a phase', () => {
  const sequence = buildSequence(
    config({ warmupMs: 10000, workMs: 20000, restMs: 5000, rounds: 2, cooldownMs: 8000 }),
  )

  it('starts in warmup at elapsed zero', () => {
    const state = currentSegment(sequence, 0)
    expect(state.index).toBe(0)
    expect(state.phase).toBe('warmup')
    expect(state.remainingInSegmentMs).toBe(10000)
    expect(state.totalRemainingMs).toBe(sequence.totalMs)
    expect(state.done).toBe(false)
  })

  it('reports remaining inside warmup', () => {
    const state = currentSegment(sequence, 4000)
    expect(state.phase).toBe('warmup')
    expect(state.remainingInSegmentMs).toBe(6000)
    expect(state.totalRemainingMs).toBe(sequence.totalMs - 4000)
  })

  it('reports the first work round inside its window', () => {
    const state = currentSegment(sequence, 15000)
    expect(state.phase).toBe('work')
    expect(state.round).toBe(1)
    expect(state.remainingInSegmentMs).toBe(15000)
  })

  it('reports the rest segment inside its window', () => {
    const state = currentSegment(sequence, 32000)
    expect(state.phase).toBe('rest')
    expect(state.round).toBe(1)
    expect(state.remainingInSegmentMs).toBe(3000)
  })

  it('reports the second work round', () => {
    const state = currentSegment(sequence, 36000)
    expect(state.phase).toBe('work')
    expect(state.round).toBe(2)
  })

  it('reports the cooldown segment', () => {
    const state = currentSegment(sequence, 56000)
    expect(state.phase).toBe('cooldown')
    expect(state.remainingInSegmentMs).toBe(7000)
  })
})

describe('currentSegment boundary rule is half open', () => {
  const sequence = buildSequence(
    config({
      warmupMs: 10000,
      workMs: 20000,
      restMs: 5000,
      rounds: 1,
      cooldownMs: 8000,
      trailingRest: true,
    }),
  )

  it('owns the start boundary not the end boundary', () => {
    const atWarmupEnd = currentSegment(sequence, 10000)
    expect(atWarmupEnd.phase).toBe('work')
    expect(atWarmupEnd.round).toBe(1)
    expect(atWarmupEnd.remainingInSegmentMs).toBe(20000)
  })

  it('crosses from work to rest exactly on the boundary', () => {
    const atWorkEnd = currentSegment(sequence, 30000)
    expect(atWorkEnd.phase).toBe('rest')
    expect(atWorkEnd.remainingInSegmentMs).toBe(5000)
  })

  it('crosses from rest to cooldown exactly on the boundary', () => {
    const atRestEnd = currentSegment(sequence, 35000)
    expect(atRestEnd.phase).toBe('cooldown')
    expect(atRestEnd.remainingInSegmentMs).toBe(8000)
  })

  it('one millisecond before a boundary stays in the earlier segment', () => {
    const justBefore = currentSegment(sequence, 9999)
    expect(justBefore.phase).toBe('warmup')
    expect(justBefore.remainingInSegmentMs).toBe(1)
  })
})

describe('currentSegment at completion', () => {
  const sequence = buildSequence(config({ workMs: 20000, restMs: 5000, rounds: 2 }))

  it('is done exactly at total elapsed', () => {
    const state = currentSegment(sequence, sequence.totalMs)
    expect(state.done).toBe(true)
    expect(state.remainingInSegmentMs).toBe(0)
    expect(state.totalRemainingMs).toBe(0)
  })

  it('stays done beyond total elapsed', () => {
    const state = currentSegment(sequence, sequence.totalMs + 100000)
    expect(state.done).toBe(true)
    expect(state.totalRemainingMs).toBe(0)
  })

  it('reports the final segment one millisecond before the end', () => {
    const state = currentSegment(sequence, sequence.totalMs - 1)
    expect(state.done).toBe(false)
    expect(state.phase).toBe('work')
    expect(state.round).toBe(2)
    expect(state.remainingInSegmentMs).toBe(1)
  })

  it('treats negative elapsed as the first segment', () => {
    const state = currentSegment(sequence, -5000)
    expect(state.index).toBe(0)
    expect(state.done).toBe(false)
  })
})

describe('currentSegment empty sequence', () => {
  it('is immediately done', () => {
    const sequence = buildSequence(config({ rounds: 0 }))
    const state = currentSegment(sequence, 0)
    expect(state.done).toBe(true)
    expect(state.totalRemainingMs).toBe(0)
  })
})
