export const PLUS_PRODUCT_ID = 'tempo_plus'

export function adsEnabled(unlocked: boolean): boolean {
  return !unlocked
}

export function adsRemoved(unlocked: boolean): boolean {
  return unlocked
}
