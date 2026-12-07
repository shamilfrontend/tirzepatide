import tirzetta25 from '../assets/tirzetta/mg-2-5.png'
import tirzetta5 from '../assets/tirzetta/mg-5.png'
import tirzetta75 from '../assets/tirzetta/mg-7-5.png'
import tirzetta10 from '../assets/tirzetta/mg-10.png'
import tirzetta125 from '../assets/tirzetta/mg-12-5.png'
import tirzetta15 from '../assets/tirzetta/mg-15.png'
import tirlideya25 from '../assets/tirlideya/mg-2-5.png'
import tirlideya5 from '../assets/tirlideya/mg-5.png'
import tirlideya75 from '../assets/tirlideya/mg-7-5.png'
import tirlideya10 from '../assets/tirlideya/mg-10.png'
import tirlideya125 from '../assets/tirlideya/mg-12-5.png'
import tirlideya15 from '../assets/tirlideya/mg-15.png'
import sejaro25 from '../assets/sejaro/mg-2-5.png'
import sejaro5 from '../assets/sejaro/mg-5.png'
import sejaro75 from '../assets/sejaro/mg-7-5.png'
import sejaro10 from '../assets/sejaro/mg-10.png'
import sejaro125 from '../assets/sejaro/mg-12-5.png'
import sejaro15 from '../assets/sejaro/mg-15.png'
import { DOSE_LEVELS, isDoseMg, type DoseMg, type DosePalette } from '../utils/doses'

export type DrugId = 'tirzetta' | 'sejaro' | 'tirlideya'

export type DrugDevice = 'autoinjector' | 'pen'

export type Drug = {
  id: DrugId
  name: string
  device: DrugDevice
  dosesMg: readonly number[]
  dialMark: string | null
  colors?: DosePalette
  boxes?: Partial<Record<DoseMg, string>>
  packNote?: string
  dosesPerPen?: number
  volumeMl?: number
  recommendOpenedDays?: number
}

const TIRZETTA_BOXES: Record<DoseMg, string> = {
  2.5: tirzetta25,
  5: tirzetta5,
  7.5: tirzetta75,
  10: tirzetta10,
  12.5: tirzetta125,
  15: tirzetta15,
}

const TIRLIDEYA_COLORS: Record<DoseMg, string> = {
  2.5: '#3475ce',
  5: '#e1293c',
  7.5: '#26868f',
  10: '#d86c20',
  12.5: '#5568dc',
  15: '#973cb3',
}

const TIRLIDEYA_BOXES: Record<DoseMg, string> = {
  2.5: tirlideya25,
  5: tirlideya5,
  7.5: tirlideya75,
  10: tirlideya10,
  12.5: tirlideya125,
  15: tirlideya15,
}

const SEJARO_COLORS: Record<DoseMg, string> = {
  2.5: '#f3475a',
  5: '#f17106',
  7.5: '#40b7a8',
  10: '#aa90d0',
  12.5: '#3878be',
  15: '#9bcd7f',
}

const SEJARO_BOXES: Record<DoseMg, string> = {
  2.5: sejaro25,
  5: sejaro5,
  7.5: sejaro75,
  10: sejaro10,
  12.5: sejaro125,
  15: sejaro15,
}

export const DRUGS: readonly Drug[] = [
  {
    id: 'tirzetta',
    name: 'Тирзетта',
    device: 'autoinjector',
    dosesMg: DOSE_LEVELS,
    dialMark: null,
    boxes: TIRZETTA_BOXES,
    packNote: 'В пачке четыре одноразовых автоинжектора по 0,5 мл. Каждый — одна доза.',
  },
  {
    id: 'sejaro',
    name: 'Седжаро',
    device: 'pen',
    dosesMg: DOSE_LEVELS,
    dialMark: '−1',
    colors: SEJARO_COLORS,
    boxes: SEJARO_BOXES,
    dosesPerPen: 4,
    volumeMl: 2.4,
  },
  {
    id: 'tirlideya',
    name: 'Тирлидея',
    device: 'pen',
    dosesMg: DOSE_LEVELS,
    dialMark: '1',
    colors: TIRLIDEYA_COLORS,
    boxes: TIRLIDEYA_BOXES,
    dosesPerPen: 4,
    volumeMl: 2.4,
    recommendOpenedDays: 30,
  },
]

const IDS = new Set<string>(DRUGS.map((item) => item.id))

const FRIDGE = 'Храните в холодильнике при 2–8 °C, в пачке и не у морозилки. Не замораживайте.'

export function isDrugId(value: string): value is DrugId {
  return IDS.has(value)
}

export function drugById(id: string | null | undefined): Drug | null {
  if (id == null) return null
  return DRUGS.find((item) => item.id === id) ?? null
}

export function deviceLabel(device: DrugDevice): string {
  return device === 'pen' ? 'Шприц-ручка' : 'Автоинжектор'
}

export function packImage(drug: Drug | null | undefined, mg: number | null | undefined): string | null {
  if (!drug?.boxes || mg == null || !isDoseMg(mg)) return null
  return drug.boxes[mg] ?? null
}

export function packLine(drug: Drug | null | undefined): string | null {
  if (drug?.packNote) return drug.packNote
  if (drug?.dosesPerPen == null) return null
  return 'На упаковке это доза одного укола. В ручке четыре такие дозы.'
}

export function storageLine(drug: Drug): string {
  const insulin = `Если параллельно колете инсулин, для препарата ${drug.name} берите другую область.`
  if (drug.recommendOpenedDays != null) {
    return `${FRIDGE} Начатую можно держать ниже 30 °C (рекомендуется не дольше ${drug.recommendOpenedDays} дней). ${insulin}`
  }
  return `${FRIDGE} Вне холодильника, не теплее 30 °C, препарат годен не дольше 21 дня. ${insulin}`
}
