import { useEffect, useState } from 'react'

export type NowFn = () => number

export type UseNowOptions = {
  now?: NowFn
  intervalMs?: number
}

export const DEFAULT_TICK_MS = 250

function defaultNow(): number {
  return Date.now()
}

export function useNow(options: UseNowOptions = {}): number {
  const now = options.now ?? defaultNow
  const intervalMs = options.intervalMs ?? DEFAULT_TICK_MS
  const [instant, setInstant] = useState<number>(() => now())

  useEffect(() => {
    const id = setInterval(() => {
      setInstant(now())
    }, intervalMs)
    return () => {
      clearInterval(id)
    }
  }, [now, intervalMs])

  return instant
}
