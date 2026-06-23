import { useMemo, useState } from 'react'
import type { PresetsState } from '../state/usePresets'
import type { TimersState } from '../state/useTimers'
import { presetsByCategory, type Preset } from '../logic/presets'
import { buildSequence, currentSegment, type IntervalSequence } from '../logic/intervals'
import { remainingFor } from '../logic/timer'
import { formatDurationLabel } from '../logic/format'
import { primeAudio } from '../effects/audio'
import {
  INTERVAL_REST_LABEL,
  INTERVAL_ROUNDS_LABEL,
  INTERVAL_ROUND_PREFIX,
  INTERVAL_START,
  INTERVAL_TITLE,
  INTERVAL_WORK_LABEL,
  PRESETS_COOKING,
  PRESETS_FOCUS,
  PRESETS_TITLE,
} from '../copy'

export type PresetsScreenProps = {
  presetsState: PresetsState
  timersState: TimersState
  now: number
}

type ActiveInterval = {
  id: string
  sequence: IntervalSequence
}

function clampInt(value: string, min: number, max: number): number {
  const parsed = Number.parseInt(value, 10)
  if (!Number.isFinite(parsed) || parsed < min) {
    return min
  }
  if (parsed > max) {
    return max
  }
  return parsed
}

function phaseLabel(phase: string): string {
  if (phase === 'work') {
    return 'Work'
  }
  if (phase === 'rest') {
    return 'Rest'
  }
  if (phase === 'warmup') {
    return 'Warm up'
  }
  return 'Cool down'
}

export default function PresetsScreen({ presetsState, timersState, now }: PresetsScreenProps) {
  const [work, setWork] = useState(30)
  const [rest, setRest] = useState(15)
  const [rounds, setRounds] = useState(8)
  const [active, setActive] = useState<ActiveInterval | null>(null)

  const cooking = useMemo(
    () => presetsByCategory(presetsState.presets, 'cooking'),
    [presetsState.presets],
  )
  const focus = useMemo(() => presetsByCategory(presetsState.presets, 'focus'), [presetsState.presets])

  function startPreset(preset: Preset) {
    primeAudio()
    const timer = timersState.addTimer({
      label: preset.label,
      durationMs: preset.durationMs,
      colorKey: preset.colorKey,
    })
    timersState.startTimer(timer.id)
  }

  function startIntervals() {
    const sequence = buildSequence({
      warmupMs: 0,
      workMs: work * 1000,
      restMs: rest * 1000,
      rounds,
      cooldownMs: 0,
      trailingRest: false,
    })
    if (sequence.totalMs <= 0) {
      return
    }
    const timer = timersState.addTimer({
      label: 'Intervals',
      durationMs: sequence.totalMs,
      colorKey: 'red',
    })
    timersState.startTimer(timer.id)
    setActive({ id: timer.id, sequence })
  }

  const activeTimer = active ? timersState.timers.find((timer) => timer.id === active.id) : undefined
  const segment =
    active && activeTimer
      ? currentSegment(active.sequence, active.sequence.totalMs - remainingFor(activeTimer, now))
      : null

  function renderChips(presets: Preset[]) {
    return (
      <div className="preset-row">
        {presets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className={'preset-chip preset-' + preset.colorKey}
            aria-label={'Start ' + preset.label + ' ' + formatDurationLabel(preset.durationMs)}
            onClick={() => startPreset(preset)}
          >
            <span className="preset-chip-label">{preset.label}</span>
            <span className="preset-chip-time">{formatDurationLabel(preset.durationMs)}</span>
          </button>
        ))}
      </div>
    )
  }

  return (
    <section className="screen screen-presets">
      <h2 className="screen-title">{PRESETS_TITLE}</h2>

      <h3 className="group-title">{PRESETS_COOKING}</h3>
      {renderChips(cooking)}

      <h3 className="group-title">{PRESETS_FOCUS}</h3>
      {renderChips(focus)}

      <h3 className="group-title">{INTERVAL_TITLE}</h3>
      <div className="interval-builder">
        <label className="field">
          <span className="field-label">{INTERVAL_WORK_LABEL}</span>
          <input
            className="interval-work"
            type="number"
            inputMode="numeric"
            min={5}
            max={3600}
            value={String(work)}
            onChange={(event) => setWork(clampInt(event.target.value, 5, 3600))}
          />
        </label>
        <label className="field">
          <span className="field-label">{INTERVAL_REST_LABEL}</span>
          <input
            className="interval-rest"
            type="number"
            inputMode="numeric"
            min={0}
            max={3600}
            value={String(rest)}
            onChange={(event) => setRest(clampInt(event.target.value, 0, 3600))}
          />
        </label>
        <label className="field">
          <span className="field-label">{INTERVAL_ROUNDS_LABEL}</span>
          <input
            className="interval-rounds"
            type="number"
            inputMode="numeric"
            min={1}
            max={99}
            value={String(rounds)}
            onChange={(event) => setRounds(clampInt(event.target.value, 1, 99))}
          />
        </label>
        <button type="button" className="interval-start" onClick={startIntervals}>
          {INTERVAL_START}
        </button>
      </div>

      {segment ? (
        <div className={'round-indicator round-' + segment.phase} data-phase={segment.phase}>
          <span className="round-phase">{phaseLabel(segment.phase)}</span>
          <span className="round-pips" aria-hidden="true">
            {Array.from({ length: rounds }, (_, index) => (
              <span
                key={index}
                className={index < segment.round ? 'round-pip round-pip-on' : 'round-pip'}
              />
            ))}
          </span>
          <span className="round-count">
            {INTERVAL_ROUND_PREFIX} {String(segment.round)} / {String(rounds)}
          </span>
        </div>
      ) : null}
    </section>
  )
}
