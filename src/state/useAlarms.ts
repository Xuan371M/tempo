import { useEffect } from 'react'
import type { Timer } from '../logic/timer'
import type { TimersState } from './useTimers'
import type { Settings } from './useSettings'
import { playChime } from '../effects/audio'
import { vibrateDone } from '../effects/vibrate'
import { releaseWakeLock, requestWakeLock } from '../effects/wakeLock'

export type UseAlarmsOptions = {
  onChime?: () => void
  onVibrate?: () => void
  onRequestWakeLock?: () => void
  onReleaseWakeLock?: () => void
}

function hasRunning(timers: Timer[]): boolean {
  return timers.some((timer) => timer.status === 'running')
}

export function useAlarms(
  timersState: TimersState,
  settings: Settings,
  now: number,
  options: UseAlarmsOptions = {},
): void {
  const { timers, refresh } = timersState
  const onChime = options.onChime ?? playChime
  const onVibrate = options.onVibrate ?? vibrateDone
  const onRequestWakeLock = options.onRequestWakeLock ?? requestWakeLock
  const onReleaseWakeLock = options.onReleaseWakeLock ?? releaseWakeLock
  const { sound, vibrate, keepAwake } = settings

  useEffect(() => {
    const finished = refresh()
    if (finished.length === 0) {
      return
    }
    if (sound) {
      onChime()
    }
    if (vibrate) {
      onVibrate()
    }
  }, [now, refresh, sound, vibrate, onChime, onVibrate])

  const running = hasRunning(timers)

  useEffect(() => {
    if (running && keepAwake) {
      onRequestWakeLock()
      return () => {
        onReleaseWakeLock()
      }
    }
    onReleaseWakeLock()
    return undefined
  }, [running, keepAwake, onRequestWakeLock, onReleaseWakeLock])
}
