import { useCallback, useMemo, useState } from 'react'
import {
  mergePresets,
  sanitizePresets,
  type Preset,
  type PresetCategory,
} from '../logic/presets'
import type { ColorKey } from '../logic/timer'
import { activeStore, readJson, writeJson, type Store } from './store'

export const PRESETS_KEY = 'tempo.presets'

let counter = 0

function makeId(): string {
  counter += 1
  return 'preset-user-' + String(counter)
}

export type NewPresetInput = {
  label: string
  durationMs: number
  category: PresetCategory
  colorKey: ColorKey
}

export type PresetsState = {
  ready: boolean
  userPresets: Preset[]
  presets: Preset[]
  addPreset: (input: NewPresetInput) => Preset
  removePreset: (id: string) => void
  clearUserPresets: () => void
}

export type UsePresetsOptions = {
  store?: Store
}

export function usePresets(options: UsePresetsOptions = {}): PresetsState {
  const store = useMemo(() => activeStore(options.store), [options.store])

  const [userPresets, setUserPresets] = useState<Preset[]>(() =>
    sanitizePresets(store ? readJson<unknown>(store, PRESETS_KEY) : null),
  )

  const persist = useCallback(
    (update: (current: Preset[]) => Preset[]) => {
      setUserPresets((current) => {
        const next = update(current)
        if (store) {
          writeJson(store, PRESETS_KEY, next)
        }
        return next
      })
    },
    [store],
  )

  const addPreset = useCallback(
    (input: NewPresetInput): Preset => {
      const preset: Preset = {
        id: makeId(),
        label: input.label,
        durationMs: input.durationMs < 0 ? 0 : input.durationMs,
        category: input.category,
        colorKey: input.colorKey,
        builtIn: false,
      }
      persist((current) => [...current, preset])
      return preset
    },
    [persist],
  )

  const removePreset = useCallback(
    (id: string) => {
      persist((current) => current.filter((preset) => preset.id !== id))
    },
    [persist],
  )

  const clearUserPresets = useCallback(() => {
    persist(() => [])
  }, [persist])

  const presets = useMemo(() => mergePresets(userPresets), [userPresets])

  return {
    ready: true,
    userPresets,
    presets,
    addPreset,
    removePreset,
    clearUserPresets,
  }
}
