import { useEffect, useState } from 'react'
import { isDone, progressFor, remainingFor, type ColorKey, type Timer } from '../logic/timer'
import { formatClockCeil } from '../logic/format'

const RING_RADIUS = 52

const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

export type DialAction = 'start' | 'pause' | 'resume' | 'reset' | 'remove'

export type DialProps = {
  timer: Timer
  now: number
  onAction: (action: DialAction, id: string) => void
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function colorClass(colorKey: ColorKey): string {
  return 'dial-' + colorKey
}

function statusFor(timer: Timer, now: number): string {
  if (isDone(timer, now)) {
    return 'done'
  }
  return timer.status
}

export default function Dial({ timer, now, onAction }: DialProps) {
  const [reduced, setReduced] = useState<boolean>(() => prefersReducedMotion())

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handler = () => setReduced(query.matches)
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', handler)
      return () => query.removeEventListener('change', handler)
    }
    return undefined
  }, [])

  const done = isDone(timer, now)
  const progress = done ? 1 : progressFor(timer, now)
  const remaining = remainingFor(timer, now)
  const status = statusFor(timer, now)
  const running = status === 'running'
  const offset = RING_CIRCUMFERENCE * (1 - progress)
  const digits = done ? '0:00' : formatClockCeil(remaining)

  const dialClass = ['timer-dial', colorClass(timer.colorKey), 'dial-status-' + status]
  if (done && !reduced) {
    dialClass.push('dial-burst')
  }

  return (
    <article className={dialClass.join(' ')} data-status={status} aria-label={timer.label}>
      <span className="dial-label">{timer.label}</span>
      <div className="dial-face">
        <svg className="dial-ring" viewBox="0 0 120 120" role="img" aria-hidden="true">
          <circle className="dial-ring-track" cx="60" cy="60" r={RING_RADIUS} />
          <circle
            className="dial-ring-fill"
            cx="60"
            cy="60"
            r={RING_RADIUS}
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={offset}
            transform="rotate(-90 60 60)"
          />
        </svg>
        <span className="dial-digits">{digits}</span>
        {done ? <span className="dial-done-mark" aria-hidden="true" /> : null}
      </div>
      <div className="timer-controls">
        {done ? (
          <button
            type="button"
            className="ctl ctl-reset"
            aria-label={'Dismiss ' + timer.label}
            onClick={() => onAction('reset', timer.id)}
          >
            Done
          </button>
        ) : running ? (
          <button
            type="button"
            className="ctl ctl-pause"
            aria-label={'Pause ' + timer.label}
            onClick={() => onAction('pause', timer.id)}
          >
            Pause
          </button>
        ) : status === 'paused' ? (
          <button
            type="button"
            className="ctl ctl-start"
            aria-label={'Resume ' + timer.label}
            onClick={() => onAction('resume', timer.id)}
          >
            Resume
          </button>
        ) : (
          <button
            type="button"
            className="ctl ctl-start"
            aria-label={'Start ' + timer.label}
            onClick={() => onAction('start', timer.id)}
          >
            Start
          </button>
        )}
        <button
          type="button"
          className="ctl ctl-reset"
          aria-label={'Reset ' + timer.label}
          onClick={() => onAction('reset', timer.id)}
        >
          Reset
        </button>
        <button
          type="button"
          className="ctl ctl-remove"
          aria-label={'Remove ' + timer.label}
          onClick={() => onAction('remove', timer.id)}
        >
          Remove
        </button>
      </div>
    </article>
  )
}
