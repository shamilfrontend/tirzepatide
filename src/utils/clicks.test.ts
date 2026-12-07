import { describe, expect, it } from 'vitest'
import { clicksForDose, doseForClicks, penScale } from './clicks'
import { DOSE_LEVELS } from './doses'

const CLICKS_BY_PEN: Record<number, number[]> = {
  2.5: [60],
  5: [30, 60],
  7.5: [20, 40, 60],
  10: [15, 30, 45, 60],
  12.5: [12, 24, 36, 48, 60],
  15: [10, 20, 30, 40, 50, 60],
}

describe('clicksForDose', () => {
  it('считает всю лестницу ручки при 60 щелчках полной дозы', () => {
    for (const penMg of DOSE_LEVELS) {
      const doses = DOSE_LEVELS.filter((dose) => dose <= penMg)
      const clicks = doses.map((dose) => clicksForDose(dose, penMg, 60)?.clicks)
      expect(clicks).toEqual(CLICKS_BY_PEN[penMg])
    }
  })

  it('для назначенных 2,5 мг берёт долю от ручки на руках', () => {
    expect(clicksForDose(2.5, 2.5, 60)?.clicks).toBe(60)
    expect(clicksForDose(2.5, 5, 60)?.clicks).toBe(30)
    expect(clicksForDose(2.5, 7.5, 60)?.clicks).toBe(20)
    expect(clicksForDose(2.5, 10, 60)?.clicks).toBe(15)
    expect(clicksForDose(2.5, 12.5, 60)?.clicks).toBe(12)
    expect(clicksForDose(2.5, 15, 60)?.clicks).toBe(10)
  })

  it('возвращает микродозу и помечает, что она ниже 2,5 мг', () => {
    const result = clicksForDose(1.25, 15, 60)
    expect(result).toMatchObject({ clicks: 5, doseMg: 1.25, belowMinimum: true, tooSmall: false })
  })

  it('не отбрасывает долю меньше одного щелчка', () => {
    const result = clicksForDose(0.01, 15, 60)
    expect(result).not.toBeNull()
    expect(result?.clicks).toBe(0)
    expect(result?.belowMinimum).toBe(true)
    expect(result?.tooSmall).toBe(true)
  })

  it('не считает дозу больше номинала ручки и ноль', () => {
    expect(clicksForDose(10, 7.5, 60)).toBeNull()
    expect(clicksForDose(0, 15, 60)).toBeNull()
  })
})

describe('doseForClicks', () => {
  it('переводит 5 щелчков ручки 15 мг в 1,25 мг', () => {
    expect(doseForClicks(5, 15, 60)?.doseMg).toBe(1.25)
  })

  it('ноль щелчков дозой не считает', () => {
    expect(doseForClicks(0, 15, 60)).toBeNull()
  })
})

describe('penScale', () => {
  it('не показывает дозы больше номинала', () => {
    expect(penScale(7.5, 60).map((row) => row.doseMg)).toEqual([2.5, 5, 7.5])
  })
})
