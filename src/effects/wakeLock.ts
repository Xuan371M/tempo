type WakeLockSentinelish = {
  release: () => Promise<void>
}

type WakeLockNavigator = {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelish>
  }
}

let sentinel: WakeLockSentinelish | null = null

let pending = false

export function wakeLockSupported(): boolean {
  if (typeof navigator === 'undefined') {
    return false
  }
  return 'wakeLock' in navigator && typeof (navigator as WakeLockNavigator).wakeLock?.request === 'function'
}

export function requestWakeLock(): void {
  if (!wakeLockSupported() || sentinel !== null || pending) {
    return
  }
  pending = true
  try {
    const api = (navigator as WakeLockNavigator).wakeLock
    if (api === undefined) {
      pending = false
      return
    }
    void api
      .request('screen')
      .then((next) => {
        sentinel = next
        pending = false
      })
      .catch(() => {
        sentinel = null
        pending = false
      })
  } catch {
    pending = false
  }
}

export function releaseWakeLock(): void {
  if (sentinel === null) {
    return
  }
  const current = sentinel
  sentinel = null
  try {
    void current.release().catch(() => undefined)
  } catch {
    return
  }
}
