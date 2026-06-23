type Navigatorish = {
  vibrate?: (pattern: number | number[]) => boolean
}

export function vibrateSupported(): boolean {
  if (typeof navigator === 'undefined') {
    return false
  }
  return typeof (navigator as Navigatorish).vibrate === 'function'
}

export function vibrateDone(): void {
  if (!vibrateSupported()) {
    return
  }
  try {
    ;(navigator as Navigatorish).vibrate?.([180, 90, 180])
  } catch {
    return
  }
}
