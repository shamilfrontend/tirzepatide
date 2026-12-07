<script setup lang="ts">
import { computed, ref } from 'vue'
import { drugById } from '../content/drugs'
import { useProfileStore } from '../stores/profile'
import { clicksForDose, doseForClicks, formatClicks, isFullClicks, penScale } from '../utils/clicks'
import { DOSE_LEVELS, MAX_DOSE_MG, doseColor, formatDose, isStoredDose, sameDose, type DoseMg } from '../utils/doses'
import { parseDecimal, parseInteger } from '../utils/number'

const profile = useProfileStore()
const drug = computed(() => drugById(profile.drugId))
const fullDraft = ref(String(profile.fullClicks))
const doseDraft = ref(profile.doseMg == null ? '' : doseInput(profile.doseMg))
const clickDraft = ref(initialClicks())
const fieldError = ref('')

const scale = computed(() => (profile.penMg == null ? [] : penScale(profile.penMg, profile.fullClicks)))
const math = computed(() => {
  if (profile.penMg == null || profile.doseMg == null) return null
  return clicksForDose(profile.doseMg, profile.penMg, profile.fullClicks)
})
const abovePen = computed(() => profile.penMg != null && profile.doseMg != null && profile.doseMg > profile.penMg)
const missing = computed(() => {
  if (profile.penMg == null) return 'Выберите номинал ручки на руках.'
  if (profile.doseMg == null) return 'Выберите дозу укола.'
  return ''
})

function doseInput(mg: number): string {
  return formatDose(mg).replace(' мг', '')
}

function initialClicks(): string {
  if (profile.penMg == null || profile.doseMg == null) return ''
  const result = clicksForDose(profile.doseMg, profile.penMg, profile.fullClicks)
  return result && result.clicks > 0 ? String(result.clicks) : ''
}

function remember(doseMg: number) {
  doseDraft.value = doseInput(doseMg)
  if (profile.penMg == null) return
  const result = clicksForDose(doseMg, profile.penMg, profile.fullClicks)
  clickDraft.value = result && result.clicks > 0 ? String(result.clicks) : ''
}

function pickPen(mg: DoseMg) {
  profile.setPen(mg)
  fieldError.value = ''
  if (profile.doseMg != null && profile.doseMg <= mg) remember(profile.doseMg)
}

function commitFullClicks(event: Event) {
  const parsed = parseInteger((event.target as HTMLInputElement).value)
  if (parsed == null || !isFullClicks(parsed)) {
    fieldError.value = 'Щелчки полного поворота — целое число от 1 до 999.'
    fullDraft.value = String(profile.fullClicks)
    return
  }
  fieldError.value = ''
  profile.setFullClicks(parsed)
  fullDraft.value = String(parsed)
  if (profile.doseMg != null && profile.penMg != null && profile.doseMg <= profile.penMg) remember(profile.doseMg)
}

function pickDose(mg: number) {
  profile.setDose(mg)
  fieldError.value = ''
  remember(mg)
}

function commitDose() {
  const raw = doseDraft.value.trim()
  if (raw === '') return
  const parsed = parseDecimal(raw)
  if (parsed == null || parsed <= 0) {
    fieldError.value = 'Введите дозу больше нуля.'
    return
  }
  if (profile.penMg == null) {
    fieldError.value = 'Сначала выберите номинал ручки.'
    return
  }
  if (parsed > profile.penMg) {
    fieldError.value = `На этой ручке нет дозы больше ${formatDose(profile.penMg)}.`
    return
  }
  if (!isStoredDose(parsed)) {
    fieldError.value = `Доза — не больше ${formatDose(MAX_DOSE_MG)}.`
    return
  }
  fieldError.value = ''
  profile.setDose(parsed)
  if (profile.doseMg != null) remember(profile.doseMg)
}

function commitTurn() {
  const raw = clickDraft.value.trim()
  if (raw === '') return
  const parsed = parseInteger(raw)
  if (parsed == null || parsed <= 0) {
    fieldError.value = 'Ноль щелчков — это не доза.'
    return
  }
  if (profile.penMg == null) {
    fieldError.value = 'Сначала выберите номинал ручки.'
    return
  }
  if (parsed > profile.fullClicks) {
    fieldError.value = 'Это больше полного поворота.'
    return
  }
  const result = doseForClicks(parsed, profile.penMg, profile.fullClicks)
  if (!result) {
    fieldError.value = 'Не получилось пересчитать щелчки.'
    return
  }
  fieldError.value = ''
  profile.setDose(result.doseMg)
  doseDraft.value = doseInput(result.doseMg)
  clickDraft.value = result.clicks > 0 ? String(result.clicks) : String(parsed)
}
</script>

<template>
  <div class="stack">
    <p class="muted">{{ drug?.name }}. Это пересчёт введённых чисел. Приложение не назначает дозу.</p>

    <section class="card">
      <h2>Ручка на руках</h2>
      <p class="muted block">Номинал купленной ручки. Полный поворот — это вся её доза.</p>
      <div class="dose-list" role="radiogroup" aria-label="Номинал ручки">
        <button
          v-for="mg in DOSE_LEVELS"
          :key="mg"
          type="button"
          role="radio"
          :aria-checked="profile.penMg === mg"
          :class="{ active: profile.penMg === mg }"
          :style="{ '--dose': doseColor(mg, drug) }"
          @click="pickPen(mg)"
        >
          {{ formatDose(mg) }}
        </button>
      </div>
    </section>

    <section v-if="profile.penMg != null" class="card">
      <h2>Полный поворот</h2>
      <label class="field">
        <span>Сколько щелчков у полной дозы</span>
        <input
          v-model="fullDraft"
          inputmode="numeric"
          autocomplete="off"
          aria-label="Щелчки полного поворота"
          @change="commitFullClicks"
        />
      </label>
    </section>

    <section v-if="scale.length" class="card">
      <h2>Дозы этой ручки</h2>
      <div class="dose-list dose-list--stack" role="radiogroup" aria-label="Доза и щелчки">
        <button
          v-for="row in scale"
          :key="row.doseMg"
          type="button"
          role="radio"
          :aria-checked="profile.doseMg != null && sameDose(profile.doseMg, row.doseMg)"
          :class="{ active: profile.doseMg != null && sameDose(profile.doseMg, row.doseMg) }"
          :style="{ '--dose': doseColor(row.doseMg, drug) }"
          @click="pickDose(row.doseMg)"
        >
          {{ formatDose(row.doseMg) }} · {{ formatClicks(row.clicks) }}
        </button>
      </div>
    </section>

    <section v-if="profile.penMg != null" class="card">
      <h2>Своя доза</h2>
      <p class="muted block">Можно указать миллиграммы или сразу число щелчков.</p>
      <label class="field">
        <span>Миллиграммы</span>
        <input v-model="doseDraft" inputmode="decimal" autocomplete="off" aria-label="Своя доза в миллиграммах" @change="commitDose" />
      </label>
      <label class="field">
        <span>Щелчки</span>
        <input v-model="clickDraft" inputmode="numeric" autocomplete="off" aria-label="Свои щелчки" @change="commitTurn" />
      </label>
    </section>

    <p v-if="fieldError" class="error" role="alert">{{ fieldError }}</p>
    <p v-else-if="abovePen && profile.penMg != null" class="error" role="alert">
      На этой ручке нет дозы больше {{ formatDose(profile.penMg) }}.
    </p>
    <p v-else-if="missing" class="muted">{{ missing }}</p>

    <section v-if="math" class="card">
      <p class="dial-result nums">{{ math.tooSmall ? '0' : formatClicks(math.clicks) }}</p>
      <p class="muted block">Это {{ formatDose(math.doseMg) }}.</p>
      <p v-if="math.full && drug?.dialMark" class="fine">Полный поворот до метки «{{ drug.dialMark }}».</p>
      <p v-else-if="!math.whole" class="fine">Точная доля — {{ math.exact.toFixed(2).replace('.', ',') }}.</p>
      <p v-if="math.belowMinimum" class="fine">2,5 мг — минимальная доза.</p>
      <p v-if="math.tooSmall" class="fine">Одного щелчка уже больше этой доли.</p>
    </section>
  </div>
</template>
