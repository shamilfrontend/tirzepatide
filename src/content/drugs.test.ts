import { describe, expect, it } from 'vitest'
import { drugById, packImage, packLine, storageLine } from './drugs'

describe('Тирзетта', () => {
  it('показывает пачку каждой дозы и не путает её с ручкой', () => {
    const drug = drugById('tirzetta')
    expect(drug?.device).toBe('autoinjector')
    expect(drug?.dosesPerPen).toBeUndefined()
    const five = packImage(drug, 5)
    const fifteen = packImage(drug, 15)
    expect(five).toBeTruthy()
    expect(fifteen).toBeTruthy()
    expect(five).not.toBe(fifteen)
    expect(five).not.toBe(packImage(drugById('tirlideya'), 5))
    expect(packImage(drug, 1.25)).toBeNull()
    expect(packLine(drug)).toBe('В пачке четыре одноразовых автоинжектора по 0,5 мл. Каждый — одна доза.')
    expect(drug).not.toBeNull()
    if (!drug) return
    expect(storageLine(drug)).toBe(
      'Храните в холодильнике при 2–8 °C, в пачке и не у морозилки. Не замораживайте. Вне холодильника, не теплее 30 °C, препарат годен не дольше 21 дня. Если параллельно колете инсулин, для препарата Тирзетта берите другую область.',
    )
  })
})

describe('Тирлидея', () => {
  it('хранит четыре дозы в ручке 2,4 мл и фото каждой коробки', () => {
    const drug = drugById('tirlideya')
    expect(drug?.dosesPerPen).toBe(4)
    expect(drug?.volumeMl).toBe(2.4)
    expect(drug?.dialMark).toBe('1')
    const five = packImage(drug, 5)
    const ten = packImage(drug, 10)
    expect(five).toBeTruthy()
    expect(ten).toBeTruthy()
    expect(five).not.toBe(ten)
    expect(packImage(drug, 1.25)).toBeNull()
    expect(packImage(drug, 5)).not.toBe(packImage(drugById('sejaro'), 5))
  })

  it('срок 30 дней — рекомендация в скобках, у Седжаро по-прежнему 21 день', () => {
    const tirlideya = drugById('tirlideya')
    const sejaro = drugById('sejaro')
    expect(tirlideya).not.toBeNull()
    expect(sejaro).not.toBeNull()
    if (!tirlideya || !sejaro) return
    expect(storageLine(tirlideya)).toBe(
      'Храните в холодильнике при 2–8 °C, в пачке и не у морозилки. Не замораживайте. Начатую можно держать ниже 30 °C (рекомендуется не дольше 30 дней). Если параллельно колете инсулин, для препарата Тирлидея берите другую область.',
    )
    expect(storageLine(sejaro)).toBe(
      'Храните в холодильнике при 2–8 °C, в пачке и не у морозилки. Не замораживайте. Вне холодильника, не теплее 30 °C, препарат годен не дольше 21 дня. Если параллельно колете инсулин, для препарата Седжаро берите другую область.',
    )
    expect(packLine(tirlideya)).toBe('На упаковке это доза одного укола. В ручке четыре такие дозы.')
    expect(packLine(sejaro)).toBe('На упаковке это доза одного укола. В ручке четыре такие дозы.')
  })
})

describe('Седжаро', () => {
  it('хранит четыре дозы в ручке 2,4 мл и фото каждой коробки', () => {
    const drug = drugById('sejaro')
    expect(drug?.dosesPerPen).toBe(4)
    expect(drug?.volumeMl).toBe(2.4)
    expect(drug?.dialMark).toBe('−1')
    const doses = [2.5, 5, 7.5, 10, 12.5, 15]
    const images = doses.map((mg) => packImage(drug, mg))
    expect(images.every((src) => src)).toBe(true)
    expect(new Set(images).size).toBe(doses.length)
    expect(packImage(drug, 1.25)).toBeNull()
  })
})
