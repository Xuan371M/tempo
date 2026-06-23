type AudioContextCtor = typeof AudioContext

type WindowWithAudio = Window & {
  AudioContext?: AudioContextCtor
  webkitAudioContext?: AudioContextCtor
}

let context: AudioContext | null = null

function resolveCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') {
    return null
  }
  const scoped = window as WindowWithAudio
  if (typeof scoped.AudioContext === 'function') {
    return scoped.AudioContext
  }
  if (typeof scoped.webkitAudioContext === 'function') {
    return scoped.webkitAudioContext
  }
  return null
}

export function audioSupported(): boolean {
  return resolveCtor() !== null
}

export function primeAudio(): void {
  const Ctor = resolveCtor()
  if (Ctor === null) {
    return
  }
  try {
    if (context === null) {
      context = new Ctor()
    }
    if (context.state === 'suspended' && typeof context.resume === 'function') {
      void context.resume()
    }
  } catch {
    context = null
  }
}

export function playChime(): void {
  const Ctor = resolveCtor()
  if (Ctor === null) {
    return
  }
  try {
    if (context === null) {
      context = new Ctor()
    }
    const ctx = context
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      void ctx.resume()
    }
    const start = ctx.currentTime
    const tones = [880, 1320, 1760]
    tones.forEach((frequency, index) => {
      const at = start + index * 0.18
      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(frequency, at)
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(0.32, at + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.34)
      oscillator.connect(gain)
      gain.connect(ctx.destination)
      oscillator.start(at)
      oscillator.stop(at + 0.36)
    })
  } catch {
    context = null
  }
}

export function resetAudio(): void {
  if (context !== null) {
    try {
      void context.close()
    } catch {
      context = null
    }
  }
  context = null
}
