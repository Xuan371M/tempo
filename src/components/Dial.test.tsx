import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Dial, { type DialAction } from './Dial'
import { makeTimer, start, type Timer } from '../logic/timer'

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  container.remove()
})

function render(timer: Timer, now: number, onAction: (action: DialAction, id: string) => void) {
  act(() => {
    root.render(<Dial timer={timer} now={now} onAction={onAction} />)
  })
}

function runningTimer(): Timer {
  const base = makeTimer({ id: 't1', label: 'Eggs', durationMs: 360000, colorKey: 'red' })
  return start(base, 20000)
}

describe('Dial', () => {
  it('renders the class hooks for a timer dial', () => {
    render(runningTimer(), 20000, () => undefined)
    expect(container.querySelector('.timer-dial')).not.toBeNull()
    expect(container.querySelector('.dial-digits')).not.toBeNull()
    expect(container.querySelector('.timer-controls')).not.toBeNull()
    expect(container.querySelector('.dial-ring')).not.toBeNull()
  })

  it('shows the formatted remaining time for a seeded running timer at a known now', () => {
    render(runningTimer(), 20000, () => undefined)
    expect(container.querySelector('.dial-digits')?.textContent).toBe('6:00')
  })

  it('counts the digits down as now advances', () => {
    const timer = runningTimer()
    render(timer, 200000, () => undefined)
    expect(container.querySelector('.dial-digits')?.textContent).toBe('3:00')
  })

  it('reflects progress in the ring stroke offset', () => {
    const timer = runningTimer()
    render(timer, 20000, () => undefined)
    const fullOffset = (container.querySelector('.dial-ring-fill') as SVGCircleElement).getAttribute(
      'stroke-dashoffset',
    )
    render(timer, 200000, () => undefined)
    const halfOffset = (container.querySelector('.dial-ring-fill') as SVGCircleElement).getAttribute(
      'stroke-dashoffset',
    )
    expect(Number(fullOffset)).toBeGreaterThan(Number(halfOffset))
    expect(Number(halfOffset)).toBeGreaterThan(0)
  })

  it('shows a done state when the timer is finished', () => {
    const timer = runningTimer()
    render(timer, 400000, () => undefined)
    expect(container.querySelector('.timer-dial')?.getAttribute('data-status')).toBe('done')
    expect(container.querySelector('.dial-done-mark')).not.toBeNull()
    expect(container.querySelector('.dial-digits')?.textContent).toBe('0:00')
  })

  it('drives the start action through onAction for an idle timer', () => {
    const idle = makeTimer({ id: 't2', label: 'Tea', durationMs: 180000, colorKey: 'blue' })
    const calls: Array<[DialAction, string]> = []
    render(idle, 0, (action, id) => calls.push([action, id]))
    const startButton = Array.from(container.querySelectorAll('button')).find(
      (node) => node.getAttribute('aria-label') === 'Start Tea',
    )
    act(() => {
      startButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(calls).toContainEqual(['start', 't2'])
  })

  it('renders without a burst class under reduced motion but still depletes the ring', () => {
    const matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })
    const original = window.matchMedia
    ;(window as unknown as { matchMedia: typeof window.matchMedia }).matchMedia =
      matchMedia as unknown as typeof window.matchMedia
    try {
      const timer = runningTimer()
      render(timer, 400000, () => undefined)
      expect(container.querySelector('.dial-burst')).toBeNull()
      expect(container.querySelector('.dial-ring-fill')).not.toBeNull()
      expect(container.querySelector('.timer-dial')?.getAttribute('data-status')).toBe('done')
    } finally {
      ;(window as unknown as { matchMedia: typeof window.matchMedia }).matchMedia = original
    }
  })
})
