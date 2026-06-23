import { useCallback, useMemo, useState } from 'react'
import { activeStore, readJson, writeJson, type Store } from './store'
import { requestPlus, restorePlus, type UnlockResult } from '../purchase/purchase'

export const SETTINGS_KEY = 'tempo.settings'

export type Settings = {
  sound: boolean
  vibrate: boolean
  keepAwake: boolean
  unlocked: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  vibrate: true,
  keepAwake: true,
  unlocked: false,
}

function asBool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') {
    return value
  }
  return fallback
}

function sanitizeSettings(value: Partial<Settings> | null): Settings {
  if (value === null || typeof value !== 'object') {
    return { ...DEFAULT_SETTINGS }
  }
  return {
    sound: asBool(value.sound, DEFAULT_SETTINGS.sound),
    vibrate: asBool(value.vibrate, DEFAULT_SETTINGS.vibrate),
    keepAwake: asBool(value.keepAwake, DEFAULT_SETTINGS.keepAwake),
    unlocked: asBool(value.unlocked, DEFAULT_SETTINGS.unlocked),
  }
}

export type SettingsState = {
  ready: boolean
  settings: Settings
  setSound: (next: boolean) => void
  setVibrate: (next: boolean) => void
  setKeepAwake: (next: boolean) => void
  setUnlocked: (next: boolean) => void
  toggleSound: () => void
  toggleVibrate: () => void
  toggleKeepAwake: () => void
  unlockPlus: () => Promise<UnlockResult>
  restorePurchase: () => Promise<UnlockResult>
}

export type UseSettingsOptions = {
  store?: Store
}

export function useSettings(options: UseSettingsOptions = {}): SettingsState {
  const store = useMemo(() => activeStore(options.store), [options.store])

  const [settings, setSettings] = useState<Settings>(() =>
    sanitizeSettings(store ? readJson<Partial<Settings>>(store, SETTINGS_KEY) : null),
  )

  const persist = useCallback(
    (update: (current: Settings) => Settings) => {
      setSettings((current) => {
        const next = update(current)
        if (store) {
          writeJson(store, SETTINGS_KEY, next)
        }
        return next
      })
    },
    [store],
  )

  const setSound = useCallback(
    (next: boolean) => {
      persist((current) => ({ ...current, sound: next }))
    },
    [persist],
  )

  const setVibrate = useCallback(
    (next: boolean) => {
      persist((current) => ({ ...current, vibrate: next }))
    },
    [persist],
  )

  const setKeepAwake = useCallback(
    (next: boolean) => {
      persist((current) => ({ ...current, keepAwake: next }))
    },
    [persist],
  )

  const setUnlocked = useCallback(
    (next: boolean) => {
      persist((current) => ({ ...current, unlocked: next }))
    },
    [persist],
  )

  const toggleSound = useCallback(() => {
    persist((current) => ({ ...current, sound: !current.sound }))
  }, [persist])

  const toggleVibrate = useCallback(() => {
    persist((current) => ({ ...current, vibrate: !current.vibrate }))
  }, [persist])

  const toggleKeepAwake = useCallback(() => {
    persist((current) => ({ ...current, keepAwake: !current.keepAwake }))
  }, [persist])

  const unlockPlus = useCallback(async (): Promise<UnlockResult> => {
    const result = await requestPlus()
    if (result === 'granted') {
      persist((current) => ({ ...current, unlocked: true }))
    }
    return result
  }, [persist])

  const restorePurchase = useCallback(async (): Promise<UnlockResult> => {
    const result = await restorePlus()
    if (result === 'granted') {
      persist((current) => ({ ...current, unlocked: true }))
    }
    return result
  }, [persist])

  return {
    ready: true,
    settings,
    setSound,
    setVibrate,
    setKeepAwake,
    setUnlocked,
    toggleSound,
    toggleVibrate,
    toggleKeepAwake,
    unlockPlus,
    restorePurchase,
  }
}
