import { describe, expect, it } from 'vitest'
import { drugById } from '../content/drugs'
import { doseChoices, doseColor, formatDose, pastDoseSeries } from './doses'

describe('formatDose', () => {
  it('оставляет десятые у ступеней и сотые у микродозы', () => {
    expect(formatDose(2.5)).toBe('2,5 мг')
    expect(formatDose(15)).toBe('15 мг')
    expect(formatDose(1.25)).toBe('1,25 мг')
  })
})

describe('doseChoices', () => {
  it('добавляет к ступеням сохранённую микродозу и не повторяет ступень', () => {
    expect(doseChoices([2.5, 5, 7.5], [1.25, 5, null])).toEqual([1.25, 2.5, 5, 7.5])
  })

  it('не добавляет дозу, которой нет в дневнике', () => {
    expect(doseChoices([2.5, 5], [99, 0])).toEqual([2.5, 5])
  })
})

describe('doseColor', () => {
  it('у Тирлидеи и Седжаро берёт цвет коробки, без препарата — общую палитру', () => {
    expect(doseColor(5)).toBe('#e4255a')
    expect(doseColor(5, drugById('sejaro'))).toBe('#f17106')
    expect(doseColor(5, drugById('tirlideya'))).toBe('#e1293c')
    expect(doseColor(2.5, drugById('tirlideya'))).toBe('#3475ce')
    expect(doseColor(12.5, drugById('tirlideya'))).toBe('#5568dc')
    expect(doseColor(null, drugById('tirlideya'))).toBe('#26868f')
  })
})

describe('pastDoseSeries', () => {
  it('без ранней ступени пишет текущую дозу на все уколы', () => {
    expect(pastDoseSeries(3, 7.5, null)).toEqual([7.5, 7.5, 7.5])
  })

  it('первые уколы получают раннюю дозу, последние — текущую', () => {
    expect(pastDoseSeries(4, 5, { mg: 2.5, count: 2 })).toEqual([5, 5, 2.5, 2.5])
  })

  it('игнорирует раннюю ступень, если она покрывает весь курс', () => {
    expect(pastDoseSeries(3, 5, { mg: 2.5, count: 3 })).toEqual([5, 5, 5])
  })
})
