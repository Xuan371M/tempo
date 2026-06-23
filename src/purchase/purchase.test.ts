import { afterEach, describe, expect, it } from 'vitest'
import {
  requestPlus,
  restorePlus,
  setBillingFacade,
  type BillingFacade,
} from './purchase'

afterEach(() => {
  setBillingFacade(null)
})

function makeFacade(overrides: Partial<BillingFacade> & { ownedValue?: boolean }): BillingFacade {
  let owned = overrides.ownedValue === true
  return {
    initialize: overrides.initialize ?? (() => Promise.resolve(true)),
    order:
      overrides.order ??
      (() => {
        owned = true
        return Promise.resolve(true)
      }),
    owned: overrides.owned ?? (() => owned),
    restore:
      overrides.restore ??
      (() => {
        owned = true
        return Promise.resolve()
      }),
  }
}

describe('purchase facade', () => {
  it('grants off device when no native store and no override', async () => {
    expect(await requestPlus()).toBe('granted')
    expect(await restorePlus()).toBe('granted')
  })

  it('grants when an injected facade orders and reports owned', async () => {
    setBillingFacade(makeFacade({}))
    expect(await requestPlus()).toBe('granted')
  })

  it('reports unavailable when the store cannot initialize', async () => {
    setBillingFacade(makeFacade({ initialize: () => Promise.resolve(false) }))
    expect(await requestPlus()).toBe('unavailable')
    expect(await restorePlus()).toBe('unavailable')
  })

  it('reports failed when ordering is rejected', async () => {
    setBillingFacade(makeFacade({ order: () => Promise.resolve(false) }))
    expect(await requestPlus()).toBe('failed')
  })

  it('reports failed when restore leaves the product unowned', async () => {
    setBillingFacade(makeFacade({ restore: () => Promise.resolve(), owned: () => false }))
    expect(await restorePlus()).toBe('failed')
  })

  it('grants on restore when the product becomes owned', async () => {
    setBillingFacade(makeFacade({}))
    expect(await restorePlus()).toBe('granted')
  })
})
