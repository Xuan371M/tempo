import { describe, expect, it } from 'vitest'
import {
  BUILT_IN_PRESETS,
  mergePresets,
  presetsByCategory,
  sanitizePreset,
  sanitizePresets,
  type Preset,
} from './presets'

function isAscii(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    if (value.charCodeAt(index) > 127) {
      return false
    }
  }
  return true
}

describe('built in presets', () => {
  it('includes the documented cooking durations', () => {
    const byLabel = new Map(BUILT_IN_PRESETS.map((p) => [p.label, p.durationMs]))
    expect(byLabel.get('Eggs')).toBe(6 * 60000)
    expect(byLabel.get('Tea')).toBe(3 * 60000)
    expect(byLabel.get('Pasta')).toBe(9 * 60000)
    expect(byLabel.get('Pizza')).toBe(12 * 60000)
    expect(byLabel.get('Steak Rest')).toBe(5 * 60000)
  })

  it('includes the documented focus durations', () => {
    const byLabel = new Map(BUILT_IN_PRESETS.map((p) => [p.label, p.durationMs]))
    expect(byLabel.get('Pomodoro')).toBe(25 * 60000)
    expect(byLabel.get('Short Break')).toBe(5 * 60000)
  })

  it('marks every built in preset as built in', () => {
    expect(BUILT_IN_PRESETS.every((p) => p.builtIn)).toBe(true)
  })

  it('uses only primary color keys', () => {
    expect(BUILT_IN_PRESETS.every((p) => ['red', 'blue', 'yellow'].includes(p.colorKey))).toBe(true)
  })

  it('uses ascii only labels', () => {
    expect(BUILT_IN_PRESETS.every((p) => isAscii(p.label))).toBe(true)
  })
})

describe('presetsByCategory', () => {
  it('returns cooking presets', () => {
    const cooking = presetsByCategory(BUILT_IN_PRESETS, 'cooking')
    expect(cooking.length).toBe(5)
    expect(cooking.every((p) => p.category === 'cooking')).toBe(true)
  })

  it('returns focus presets', () => {
    const focus = presetsByCategory(BUILT_IN_PRESETS, 'focus')
    expect(focus.length).toBe(2)
    expect(focus.every((p) => p.category === 'focus')).toBe(true)
  })
})

describe('sanitizePreset', () => {
  it('accepts a well formed user preset and forces builtIn false', () => {
    const preset = sanitizePreset({
      id: 'u1',
      label: 'Brew',
      durationMs: 240000,
      category: 'cooking',
      colorKey: 'blue',
      builtIn: true,
    })
    expect(preset).not.toBe(null)
    expect(preset?.builtIn).toBe(false)
    expect(preset?.durationMs).toBe(240000)
  })

  it('defaults an unknown category and color', () => {
    const preset = sanitizePreset({
      id: 'u2',
      label: 'Thing',
      durationMs: 1000,
      category: 'mystery' as unknown as 'cooking',
      colorKey: 'green' as unknown as 'red',
    })
    expect(preset?.category).toBe('cooking')
    expect(preset?.colorKey).toBe('red')
  })

  it('rejects entries with a missing id or label', () => {
    expect(sanitizePreset({ label: 'No Id', durationMs: 1000 })).toBe(null)
    expect(sanitizePreset({ id: 'no-label', durationMs: 1000 })).toBe(null)
  })

  it('rejects negative or non finite durations', () => {
    expect(sanitizePreset({ id: 'a', label: 'A', durationMs: -1 })).toBe(null)
    expect(sanitizePreset({ id: 'b', label: 'B', durationMs: Number.NaN })).toBe(null)
  })

  it('rejects null', () => {
    expect(sanitizePreset(null)).toBe(null)
  })
})

describe('sanitizePresets', () => {
  it('filters out malformed entries', () => {
    const presets = sanitizePresets([
      { id: 'ok', label: 'Ok', durationMs: 1000, category: 'focus', colorKey: 'yellow' },
      { nope: true },
      42,
      null,
    ])
    expect(presets.length).toBe(1)
    expect(presets[0].id).toBe('ok')
  })

  it('returns an empty array for non array input', () => {
    expect(sanitizePresets('nope')).toEqual([])
    expect(sanitizePresets(null)).toEqual([])
  })
})

describe('mergePresets', () => {
  it('returns the built ins when there are no user presets', () => {
    const merged = mergePresets([])
    expect(merged.length).toBe(BUILT_IN_PRESETS.length)
    expect(merged.map((p) => p.id)).toEqual(BUILT_IN_PRESETS.map((p) => p.id))
  })

  it('appends user presets after the built ins', () => {
    const user: Preset = {
      id: 'u-custom',
      label: 'Custom',
      durationMs: 90000,
      category: 'cooking',
      colorKey: 'yellow',
      builtIn: false,
    }
    const merged = mergePresets([user])
    expect(merged.length).toBe(BUILT_IN_PRESETS.length + 1)
    expect(merged[merged.length - 1].id).toBe('u-custom')
  })

  it('lets a user preset override a built in by id while keeping it flagged built in', () => {
    const override: Preset = {
      id: 'builtin-eggs',
      label: 'Soft Eggs',
      durationMs: 300000,
      category: 'cooking',
      colorKey: 'yellow',
      builtIn: false,
    }
    const merged = mergePresets([override])
    const eggs = merged.find((p) => p.id === 'builtin-eggs')
    expect(eggs?.label).toBe('Soft Eggs')
    expect(eggs?.durationMs).toBe(300000)
    expect(eggs?.builtIn).toBe(true)
    expect(merged.length).toBe(BUILT_IN_PRESETS.length)
  })
})
