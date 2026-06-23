import { describe, expect, it } from 'vitest'
import {
  ceilSeconds,
  clockParts,
  formatClock,
  formatClockCeil,
  formatDurationLabel,
  pad2,
} from './format'

function isAscii(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    if (value.charCodeAt(index) > 127) {
      return false
    }
  }
  return true
}

describe('pad2', () => {
  it('pads single digits with a leading zero', () => {
    expect(pad2(0)).toBe('00')
    expect(pad2(5)).toBe('05')
    expect(pad2(9)).toBe('09')
  })

  it('leaves two digit numbers untouched', () => {
    expect(pad2(10)).toBe('10')
    expect(pad2(59)).toBe('59')
  })

  it('floors fractional values and guards negatives', () => {
    expect(pad2(7.9)).toBe('07')
    expect(pad2(-3)).toBe('00')
  })
})

describe('clockParts', () => {
  it('splits milliseconds into hours minutes seconds', () => {
    const parts = clockParts(3661000)
    expect(parts.hours).toBe(1)
    expect(parts.minutes).toBe(1)
    expect(parts.seconds).toBe(1)
  })

  it('floors to whole seconds', () => {
    const parts = clockParts(5999)
    expect(parts.seconds).toBe(5)
    expect(parts.minutes).toBe(0)
  })

  it('treats negatives as zero', () => {
    const parts = clockParts(-1000)
    expect(parts.hours).toBe(0)
    expect(parts.minutes).toBe(0)
    expect(parts.seconds).toBe(0)
  })
})

describe('formatClock mm:ss', () => {
  it('formats six minutes as 6:00', () => {
    expect(formatClock(360000)).toBe('6:00')
  })

  it('formats three minutes as 3:00', () => {
    expect(formatClock(180000)).toBe('3:00')
  })

  it('formats one minute five seconds as 1:05', () => {
    expect(formatClock(65000)).toBe('1:05')
  })

  it('formats sub minute as 0:ss', () => {
    expect(formatClock(9000)).toBe('0:09')
    expect(formatClock(45000)).toBe('0:45')
  })

  it('formats zero as 0:00', () => {
    expect(formatClock(0)).toBe('0:00')
  })

  it('guards negative input to 0:00', () => {
    expect(formatClock(-5000)).toBe('0:00')
  })
})

describe('formatClock h:mm:ss', () => {
  it('formats one hour five minutes as 1:05:00', () => {
    expect(formatClock(3900000)).toBe('1:05:00')
  })

  it('formats one hour exactly as 1:00:00', () => {
    expect(formatClock(3600000)).toBe('1:00:00')
  })

  it('formats two hours three minutes seven seconds', () => {
    expect(formatClock(7387000)).toBe('2:03:07')
  })
})

describe('formatDurationLabel', () => {
  it('labels minutes and seconds', () => {
    expect(formatDurationLabel(65000)).toBe('1m 5s')
  })

  it('labels whole minutes only', () => {
    expect(formatDurationLabel(360000)).toBe('6m')
  })

  it('labels hours minutes seconds', () => {
    expect(formatDurationLabel(3661000)).toBe('1h 1m 1s')
  })

  it('labels seconds only', () => {
    expect(formatDurationLabel(45000)).toBe('45s')
  })

  it('labels zero as 0s', () => {
    expect(formatDurationLabel(0)).toBe('0s')
  })
})

describe('ceilSeconds and formatClockCeil', () => {
  it('rounds up partial seconds', () => {
    expect(ceilSeconds(4001)).toBe(5)
    expect(ceilSeconds(4000)).toBe(4)
  })

  it('formats ceil clock so a running timer shows the upper second', () => {
    expect(formatClockCeil(5999)).toBe('0:06')
    expect(formatClockCeil(5000)).toBe('0:05')
  })
})

describe('format ascii guarantee', () => {
  it('produces ascii only strings', () => {
    expect(isAscii(formatClock(3661000))).toBe(true)
    expect(isAscii(formatDurationLabel(3661000))).toBe(true)
    expect(isAscii(formatClock(65000))).toBe(true)
  })
})
