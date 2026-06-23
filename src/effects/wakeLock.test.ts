import { afterEach, describe, expect, it, vi } from 'vitest'
import { releaseWakeLock, requestWakeLock, wakeLockSupported } from './wakeLock'

type WakeNav = Navigator & { wakeLock?: unknown }

afterEach(() => {
  releaseWakeLock()
  delete (navigator as WakeNav).wakeLock
})

describe('wake lock effect guards', () => {
  it('reports unsupported when navigator.wakeLock is absent', () => {
    expect(wakeLockSupported()).toBe(false)
  })

  it('does not throw when requesting or releasing without support', () => {
    expect(() => requestWakeLock()).not.toThrow()
    expect(() => releaseWakeLock()).not.toThrow()
  })

  it('requests a screen wake lock when supported', async () => {
    const sentinel = { release: vi.fn().mockResolvedValue(undefined) }
    const request = vi.fn().mockResolvedValue(sentinel)
    ;(navigator as WakeNav).wakeLock = { request }
    expect(wakeLockSupported()).toBe(true)
    requestWakeLock()
    await Promise.resolve()
    expect(request).toHaveBeenCalledWith('screen')
    releaseWakeLock()
    expect(sentinel.release).toHaveBeenCalled()
  })

  it('swallows a rejected wake lock request', async () => {
    const request = vi.fn().mockRejectedValue(new Error('denied'))
    ;(navigator as WakeNav).wakeLock = { request }
    expect(() => requestWakeLock()).not.toThrow()
    await Promise.resolve()
    await Promise.resolve()
    expect(request).toHaveBeenCalled()
  })
})
