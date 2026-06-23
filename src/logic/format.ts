function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function safeMs(value: unknown): number {
  if (!isFiniteNumber(value) || value < 0) {
    return 0
  }
  return value
}

export function pad2(value: number): string {
  const guarded = value < 0 ? 0 : Math.floor(value)
  return guarded < 10 ? '0' + String(guarded) : String(guarded)
}

export function clockParts(ms: number): { hours: number; minutes: number; seconds: number } {
  const totalSeconds = Math.floor(safeMs(ms) / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return { hours, minutes, seconds }
}

export function formatClock(ms: number): string {
  const { hours, minutes, seconds } = clockParts(ms)
  if (hours > 0) {
    return String(hours) + ':' + pad2(minutes) + ':' + pad2(seconds)
  }
  return String(minutes) + ':' + pad2(seconds)
}

export function formatDurationLabel(ms: number): string {
  const { hours, minutes, seconds } = clockParts(ms)
  const parts: string[] = []
  if (hours > 0) {
    parts.push(String(hours) + 'h')
  }
  if (minutes > 0) {
    parts.push(String(minutes) + 'm')
  }
  if (seconds > 0) {
    parts.push(String(seconds) + 's')
  }
  if (parts.length === 0) {
    return '0s'
  }
  return parts.join(' ')
}

export function ceilSeconds(ms: number): number {
  return Math.ceil(safeMs(ms) / 1000)
}

export function formatClockCeil(ms: number): string {
  return formatClock(ceilSeconds(ms) * 1000)
}
