export type SegmentPhase = 'warmup' | 'work' | 'rest' | 'cooldown'

export type IntervalConfig = {
  warmupMs: number
  workMs: number
  restMs: number
  rounds: number
  cooldownMs: number
  trailingRest: boolean
}

export type Segment = {
  phase: SegmentPhase
  round: number
  durationMs: number
  startMs: number
  endMs: number
}

export type IntervalSequence = {
  segments: Segment[]
  totalMs: number
}

export type SegmentState = {
  index: number
  phase: SegmentPhase
  round: number
  remainingInSegmentMs: number
  totalRemainingMs: number
  done: boolean
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function nonNegative(value: unknown): number {
  if (!isFiniteNumber(value) || value < 0) {
    return 0
  }
  return value
}

function roundCount(value: unknown): number {
  if (!isFiniteNumber(value) || value < 1) {
    return 0
  }
  return Math.floor(value)
}

export const DEFAULT_INTERVAL_CONFIG: IntervalConfig = {
  warmupMs: 0,
  workMs: 30000,
  restMs: 15000,
  rounds: 8,
  cooldownMs: 0,
  trailingRest: false,
}

export function buildSequence(config: IntervalConfig): IntervalSequence {
  const warmupMs = nonNegative(config.warmupMs)
  const workMs = nonNegative(config.workMs)
  const restMs = nonNegative(config.restMs)
  const cooldownMs = nonNegative(config.cooldownMs)
  const rounds = roundCount(config.rounds)
  const trailingRest = config.trailingRest === true

  const segments: Segment[] = []
  let cursor = 0

  function push(phase: SegmentPhase, round: number, durationMs: number) {
    if (durationMs <= 0) {
      return
    }
    segments.push({
      phase,
      round,
      durationMs,
      startMs: cursor,
      endMs: cursor + durationMs,
    })
    cursor += durationMs
  }

  push('warmup', 0, warmupMs)
  for (let index = 0; index < rounds; index += 1) {
    const round = index + 1
    push('work', round, workMs)
    const isLast = index === rounds - 1
    if (!isLast || trailingRest) {
      push('rest', round, restMs)
    }
  }
  push('cooldown', 0, cooldownMs)

  return { segments, totalMs: cursor }
}

export function currentSegment(sequence: IntervalSequence, elapsedMs: number): SegmentState {
  const elapsed = nonNegative(elapsedMs)
  const total = sequence.totalMs

  if (sequence.segments.length === 0 || elapsed >= total) {
    return {
      index: sequence.segments.length - 1,
      phase: sequence.segments.length === 0 ? 'cooldown' : sequence.segments[sequence.segments.length - 1].phase,
      round: 0,
      remainingInSegmentMs: 0,
      totalRemainingMs: 0,
      done: true,
    }
  }

  for (let index = 0; index < sequence.segments.length; index += 1) {
    const segment = sequence.segments[index]
    if (elapsed < segment.endMs) {
      return {
        index,
        phase: segment.phase,
        round: segment.round,
        remainingInSegmentMs: segment.endMs - elapsed,
        totalRemainingMs: total - elapsed,
        done: false,
      }
    }
  }

  const last = sequence.segments[sequence.segments.length - 1]
  return {
    index: sequence.segments.length - 1,
    phase: last.phase,
    round: last.round,
    remainingInSegmentMs: 0,
    totalRemainingMs: 0,
    done: true,
  }
}
