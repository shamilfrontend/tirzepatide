import { describe, expect, it } from 'vitest'
import { drugById } from './drugs'
import { injectionGuide, injectionGuideFor } from './injection'

function textOf(drugId: 'tirlideya' | 'sejaro' | 'tirzetta'): string {
  const drug = drugById(drugId)
  if (!drug) return ''
  const guide = injectionGuideFor(drug)
  return [guide?.steps.map((step) => step.text).join(' '), guide?.note].filter(Boolean).join(' ')
}

describe('инструкция укола', () => {
  it('у Тирлидеи полная доза — метка 1, счёт до 5 и выброс после четвёртой', () => {
    const text = textOf('tirlideya')
    expect(text).toContain('длинная черта')
    expect(text).toContain('досчитайте до 5')
    expect(text).toContain('«1»')
    expect(text).toContain('После четвёртой дозы')
    expect(text).not.toContain('−1')
    expect(text).not.toContain('до 10')
    expect(text).not.toContain('30 дней')
  })

  it('Седжаро остаётся на метке −1 и счёте до 10', () => {
    const drug = drugById('sejaro')
    expect(drug).not.toBeNull()
    if (!drug) return
    const viaDrug = injectionGuideFor(drug)
    const viaMark = injectionGuide('pen', '−1')
    expect(viaDrug?.steps.map((step) => step.text)).toEqual(viaMark?.steps.map((step) => step.text))
    const text = textOf('sejaro')
    expect(text).toContain('«−1»')
    expect(text).toContain('Досчитайте до 10')
    expect(text).not.toContain('длинная черта')
  })
})
