import type { ColorKey } from './timer'

export type PresetCategory = 'cooking' | 'focus'

export type Preset = {
  id: string
  label: string
  durationMs: number
  category: PresetCategory
  colorKey: ColorKey
  builtIn: boolean
}

function minutes(value: number): number {
  return value * 60 * 1000
}

export const BUILT_IN_PRESETS: Preset[] = [
  { id: 'builtin-eggs', label: 'Eggs', durationMs: minutes(6), category: 'cooking', colorKey: 'red', builtIn: true },
  { id: 'builtin-tea', label: 'Tea', durationMs: minutes(3), category: 'cooking', colorKey: 'blue', builtIn: true },
  { id: 'builtin-pasta', label: 'Pasta', durationMs: minutes(9), category: 'cooking', colorKey: 'yellow', builtIn: true },
  { id: 'builtin-pizza', label: 'Pizza', durationMs: minutes(12), category: 'cooking', colorKey: 'red', builtIn: true },
  {
    id: 'builtin-steak-rest',
    label: 'Steak Rest',
    durationMs: minutes(5),
    category: 'cooking',
    colorKey: 'blue',
    builtIn: true,
  },
  {
    id: 'builtin-pomodoro',
    label: 'Pomodoro',
    durationMs: minutes(25),
    category: 'focus',
    colorKey: 'blue',
    builtIn: true,
  },
  {
    id: 'builtin-short-break',
    label: 'Short Break',
    durationMs: minutes(5),
    category: 'focus',
    colorKey: 'yellow',
    builtIn: true,
  },
]

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isColorKey(value: unknown): value is ColorKey {
  return value === 'red' || value === 'blue' || value === 'yellow'
}

function isCategory(value: unknown): value is PresetCategory {
  return value === 'cooking' || value === 'focus'
}

export function sanitizePreset(value: Partial<Preset> | null): Preset | null {
  if (value === null || typeof value !== 'object') {
    return null
  }
  if (typeof value.id !== 'string' || typeof value.label !== 'string') {
    return null
  }
  if (!isFiniteNumber(value.durationMs) || value.durationMs < 0) {
    return null
  }
  return {
    id: value.id,
    label: value.label,
    durationMs: value.durationMs,
    category: isCategory(value.category) ? value.category : 'cooking',
    colorKey: isColorKey(value.colorKey) ? value.colorKey : 'red',
    builtIn: false,
  }
}

export function sanitizePresets(value: unknown): Preset[] {
  if (!Array.isArray(value)) {
    return []
  }
  const result: Preset[] = []
  for (const entry of value) {
    const preset = sanitizePreset(entry as Partial<Preset>)
    if (preset !== null) {
      result.push(preset)
    }
  }
  return result
}

export function mergePresets(userPresets: Preset[]): Preset[] {
  const userById = new Map<string, Preset>()
  for (const preset of userPresets) {
    userById.set(preset.id, preset)
  }
  const merged: Preset[] = []
  for (const builtIn of BUILT_IN_PRESETS) {
    const override = userById.get(builtIn.id)
    merged.push(override ? { ...override, builtIn: true } : builtIn)
  }
  for (const preset of userPresets) {
    if (!BUILT_IN_PRESETS.some((builtIn) => builtIn.id === preset.id)) {
      merged.push(preset)
    }
  }
  return merged
}

export function presetsByCategory(presets: Preset[], category: PresetCategory): Preset[] {
  return presets.filter((preset) => preset.category === category)
}
