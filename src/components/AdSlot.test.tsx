import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import AdSlot from './AdSlot'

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

describe('AdSlot', () => {
  it('renders a reserved placeholder for free users', () => {
    act(() => {
      root.render(<AdSlot unlocked={false} />)
    })
    expect(container.querySelector('.ad-slot')).not.toBeNull()
    expect(container.querySelector('.ad-slot-frame')).not.toBeNull()
  })

  it('renders nothing once unlocked', () => {
    act(() => {
      root.render(<AdSlot unlocked={true} />)
    })
    expect(container.querySelector('.ad-slot')).toBeNull()
  })

  it('shows a remove-ads control only when a handler is provided', () => {
    act(() => {
      root.render(<AdSlot unlocked={false} onRemoveAds={() => undefined} />)
    })
    expect(container.querySelector('.ad-slot-remove')).not.toBeNull()
  })
})
