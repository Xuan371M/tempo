import { afterEach, describe, expect, it, vi } from 'vitest'
import { audioSupported, playChime, primeAudio, resetAudio } from './audio'

type AudioWindow = Window & {
  AudioContext?: unknown
  webkitAudioContext?: unknown
}

afterEach(() => {
  resetAudio()
  const scoped = window as AudioWindow
  delete scoped.AudioContext
  delete scoped.webkitAudioContext
})

describe('audio effect guards', () => {
  it('reports unsupported when no AudioContext exists', () => {
    expect(audioSupported()).toBe(false)
  })

  it('does not throw when priming or playing without support', () => {
    expect(() => primeAudio()).not.toThrow()
    expect(() => playChime()).not.toThrow()
  })

  it('uses a feature-detected AudioContext when present', () => {
    const oscillator = {
      type: 'sine',
      frequency: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    }
    const gain = {
      gain: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    }
    const ctx = {
      state: 'running',
      currentTime: 0,
      resume: vi.fn(),
      close: vi.fn().mockResolvedValue(undefined),
      createOscillator: vi.fn().mockReturnValue(oscillator),
      createGain: vi.fn().mockReturnValue(gain),
      destination: {},
    }
    function FakeAudioContext() {
      return ctx
    }
    ;(window as AudioWindow).AudioContext = FakeAudioContext as unknown
    expect(audioSupported()).toBe(true)
    expect(() => playChime()).not.toThrow()
    expect(ctx.createOscillator).toHaveBeenCalled()
    expect(oscillator.start).toHaveBeenCalled()
  })

  it('falls back to webkitAudioContext when present', () => {
    const ctor = vi.fn().mockImplementation(() => {
      throw new Error('blocked')
    })
    ;(window as AudioWindow).webkitAudioContext = ctor
    expect(audioSupported()).toBe(true)
    expect(() => playChime()).not.toThrow()
  })
})
