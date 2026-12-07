import { plural } from './plural'
import { DOSE_LEVELS, MIN_LABELED_DOSE_MG, isDoseMg, isStoredDose, roundDose, type DoseMg } from './doses'

export const DEFAULT_FULL_CLICKS = 60

export const MAX_FULL_CLICKS = 999

export type ClickMath = {
  clicks: number
  exact: number
  doseMg: number
  belowMinimum: boolean
  tooSmall: boolean
  whole: boolean
  full: boolean
}

export function isFullClicks(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= MAX_FULL_CLICKS
}

export function clicksForDose(doseMg: number, penMg: number, fullClicks: number): ClickMath | null {
  if (!isStoredDose(doseMg) || !isDoseMg(penMg) || !isFullClicks(fullClicks)) return null
  if (doseMg > penMg) return null
  const exact = (fullClicks * doseMg) / penMg
  const clicks = Math.round(exact)
  return describe(doseMg, penMg, exact, clicks)
}

export function doseForClicks(clicks: number, penMg: number, fullClicks: number): ClickMath | null {
  if (!Number.isInteger(clicks) || clicks < 1 || !isDoseMg(penMg) || !isFullClicks(fullClicks)) return null
  if (clicks > fullClicks) return null
  const doseMg = roundDose((penMg * clicks) / fullClicks)
  if (!isStoredDose(doseMg)) return null
  const exact = (fullClicks * doseMg) / penMg
  return describe(doseMg, penMg, exact, Math.round(exact))
}

export function penScale(penMg: number, fullClicks: number): ClickMath[] {
  if (!isDoseMg(penMg)) return []
  const rows: ClickMath[] = []
  for (const doseMg of DOSE_LEVELS) {
    if (doseMg > penMg) continue
    const row = clicksForDose(doseMg, penMg, fullClicks)
    if (row) rows.push(row)
  }
  return rows
}

export function formatClicks(count: number): string {
  const rounded = Math.round(count)
  return `${rounded} ${plural(rounded, 'щелчок', 'щелчка', 'щелчков')}`
}

function describe(doseMg: number, penMg: DoseMg, exact: number, clicks: number): ClickMath {
  return {
    clicks,
    exact,
    doseMg,
    belowMinimum: doseMg < MIN_LABELED_DOSE_MG,
    tooSmall: clicks === 0 && exact > 0,
    whole: Math.abs(exact - clicks) < 1e-9,
    full: Math.abs(doseMg - penMg) < 1e-9,
  }
}
