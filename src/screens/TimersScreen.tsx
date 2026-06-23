import { useState } from 'react'
import Dial, { type DialAction } from '../components/Dial'
import type { TimersState } from '../state/useTimers'
import { primeAudio } from '../effects/audio'
import {
  ADD_TIMER_CANCEL,
  ADD_TIMER_CONFIRM,
  ADD_TIMER_LABEL,
  ADD_TIMER_TITLE,
  DURATION_MINUTES_LABEL,
  DURATION_NAME_LABEL,
  DURATION_SECONDS_LABEL,
  TIMERS_EMPTY,
  TIMERS_TITLE,
} from '../copy'

export type TimersScreenProps = {
  timersState: TimersState
  now: number
}

function clampInt(value: string, max: number): number {
  const parsed = Number.parseInt(value, 10)
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0
  }
  if (parsed > max) {
    return max
  }
  return parsed
}

export default function TimersScreen({ timersState, now }: TimersScreenProps) {
  const [open, setOpen] = useState(false)
  const [minutes, setMinutes] = useState(5)
  const [seconds, setSeconds] = useState(0)
  const [name, setName] = useState('')

  function handleAction(action: DialAction, id: string) {
    if (action === 'start' || action === 'resume') {
      primeAudio()
    }
    if (action === 'start') {
      timersState.startTimer(id)
    } else if (action === 'pause') {
      timersState.pauseTimer(id)
    } else if (action === 'resume') {
      timersState.resumeTimer(id)
    } else if (action === 'reset') {
      timersState.resetTimer(id)
    } else if (action === 'remove') {
      timersState.removeTimer(id)
    }
  }

  function handleCreate() {
    const durationMs = (minutes * 60 + seconds) * 1000
    if (durationMs <= 0) {
      return
    }
    const label = name.trim().length > 0 ? name.trim() : 'Timer'
    primeAudio()
    const timer = timersState.addTimer({ label, durationMs })
    timersState.startTimer(timer.id)
    setOpen(false)
    setName('')
    setMinutes(5)
    setSeconds(0)
  }

  return (
    <section className="screen screen-timers">
      <h2 className="screen-title">{TIMERS_TITLE}</h2>

      <div className="dial-grid">
        {timersState.timers.map((timer) => (
          <Dial key={timer.id} timer={timer} now={now} onAction={handleAction} />
        ))}

        <button
          type="button"
          className="add-timer"
          aria-label={ADD_TIMER_LABEL}
          onClick={() => setOpen(true)}
        >
          <span className="add-timer-plus" aria-hidden="true" />
          <span className="add-timer-text">{ADD_TIMER_LABEL}</span>
        </button>
      </div>

      {timersState.timers.length === 0 ? <p className="screen-empty">{TIMERS_EMPTY}</p> : null}

      {open ? (
        <div className="add-timer-sheet" role="dialog" aria-label={ADD_TIMER_TITLE}>
          <h3 className="sheet-title">{ADD_TIMER_TITLE}</h3>
          <label className="field">
            <span className="field-label">{DURATION_NAME_LABEL}</span>
            <input
              className="name-input"
              type="text"
              value={name}
              maxLength={24}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <div className="duration-input">
            <label className="field">
              <span className="field-label">{DURATION_MINUTES_LABEL}</span>
              <input
                className="minutes-input"
                type="number"
                inputMode="numeric"
                min={0}
                max={999}
                value={String(minutes)}
                onChange={(event) => setMinutes(clampInt(event.target.value, 999))}
              />
            </label>
            <label className="field">
              <span className="field-label">{DURATION_SECONDS_LABEL}</span>
              <input
                className="seconds-input"
                type="number"
                inputMode="numeric"
                min={0}
                max={59}
                value={String(seconds)}
                onChange={(event) => setSeconds(clampInt(event.target.value, 59))}
              />
            </label>
          </div>
          <div className="sheet-actions">
            <button type="button" className="sheet-confirm" onClick={handleCreate}>
              {ADD_TIMER_CONFIRM}
            </button>
            <button type="button" className="sheet-cancel" onClick={() => setOpen(false)}>
              {ADD_TIMER_CANCEL}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
