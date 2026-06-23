import { afterEach, describe, expect, it, vi } from 'vitest'
import { vibrateDone, vibrateSupported } from './vibrate'

type VibrateNav = Navigator & { vibrate?: unknown }

afterEach(() => {
  delete (navigator as VibrateNav).vibrate
})

describe('vibrate effect guards', () => {
  it('reports unsupported when navigator.vibrate is absent', () => {
    expect(vibrateSupported()).toBe(false)
  })

  it('does not throw when vibrating without support', () => {
    expect(() => vibrateDone()).not.toThrow()
  })

  it('calls navigator.vibrate with a pattern when supported', () => {
    const vibrate = vi.fn().mockReturnValue(true)
    ;(navigator as VibrateNav).vibrate = vibrate
    expect(vibrateSupported()).toBe(true)
    vibrateDone()
    expect(vibrate).toHaveBeenCalledWith([180, 90, 180])
  })

  it('swallows errors thrown by navigator.vibrate', () => {
    ;(navigator as VibrateNav).vibrate = () => {
      throw new Error('blocked')
    }
    expect(() => vibrateDone()).not.toThrow()
  })
})
