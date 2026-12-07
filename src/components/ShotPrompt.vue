<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { drugById } from '../content/drugs'
import { useNow } from '../composables/useNow'
import { useInjectionsStore } from '../stores/injections'
import { useProfileStore } from '../stores/profile'
import type { ShotSide, ShotZone } from '../types'
import { clicksForDose, formatClicks } from '../utils/clicks'
import { formatTime, isDateInput, parseDateOnly, toDateInput } from '../utils/dates'
import { parseClock } from '../utils/dose'
import { DOSE_LEVELS, MIN_LABELED_DOSE_MG, doseChoices, doseColor, formatDose, isStoredDose, sameDose } from '../utils/doses'
import { nextSite } from '../utils/sites'
import BottomSheet from './BottomSheet.vue'
import DialPanel from './DialPanel.vue'
import Icon from './Icon.vue'
import SiteFields from './SiteFields.vue'

const injections = useInjectionsStore()
const profile = useProfileStore()
const now = useNow()
const open = ref(false)
const dialOpen = ref(false)
const shotDate = ref('')
const shotTime = ref('')
const shotDose = ref<number | null>(null)
const zone = ref<ShotZone | null>('abdomen')
const side = ref<ShotSide | null>('left')
const error = ref('')

const drug = computed(() => drugById(profile.drugId))
const pen = computed(() => drug.value?.device === 'pen')
const doses = computed(() => doseChoices(
  drug.value?.dosesMg ?? DOSE_LEVELS,
  profile.showClicks ? [profile.doseMg] : [],
))
const dialMath = computed(() => {
  if (!pen.value || profile.penMg == null || shotDose.value == null) return null
  return clicksForDose(shotDose.value, profile.penMg, profile.fullClicks)
})
const dialLine = computed(() => {
  const math = dialMath.value
  if (!math) return 'Номинал ручки и щелчки'
  if (math.tooSmall) return 'Меньше одного щелчка'
  return formatClicks(math.clicks)
})

watch(() => profile.doseMg, (mg) => {
  if (open.value && mg != null) shotDose.value = mg
})

function markNow() {
  const date = new Date()
  shotDate.value = toDateInput(date)
  shotTime.value = formatTime(date)
  const current = profile.doseMg
  const listed = current != null && doses.value.some((mg) => sameDose(mg, current))
  shotDose.value = listed ? current : null
  dialOpen.value = false
  error.value = ''
  const suggestion = nextSite(injections.last)
  zone.value = suggestion.zone
  side.value = suggestion.side
  open.value = true
}

function pickDose(mg: number) {
  shotDose.value = mg
}

function save() {
  if (!isDateInput(shotDate.value)) {
    error.value = 'Укажите дату укола.'
    return
  }
  const clock = parseClock(shotTime.value.slice(0, 5))
  if (!clock) {
    error.value = 'Укажите время укола.'
    return
  }
  const at = parseDateOnly(shotDate.value)
  at.setHours(clock.hours, clock.minutes, 0, 0)
  if (at.getTime() > now.value.getTime()) {
    error.value = 'Дата и время не могут быть в будущем.'
    return
  }
  if ((zone.value == null) !== (side.value == null)) {
    error.value = 'Укажите и место, и сторону.'
    return
  }
  const site = zone.value && side.value ? { zone: zone.value, side: side.value } : undefined
  const dose = shotDose.value != null && isStoredDose(shotDose.value) ? shotDose.value : null
  injections.add(at, site, dose)
  open.value = false
}

defineExpose({ markNow })
</script>

<template>
  <BottomSheet :open="open" title="Укол сделан" @close="open = false">
    <form class="stack" @submit.prevent="save">
      <p class="muted">Дата может быть сегодняшней или прошлой. Доза запишется на этот укол.</p>
      <label class="field">
        <span>Дата</span>
        <input v-model="shotDate" type="date" :max="toDateInput(now)" required />
      </label>
      <label class="field">
        <span>Время</span>
        <input v-model="shotTime" type="time" step="60" required />
      </label>
      <div class="field">
        <span id="shot-dose-label">Доза</span>
        <div class="dose-list" role="radiogroup" aria-labelledby="shot-dose-label">
          <button
            v-for="mg in doses"
            :key="mg"
            type="button"
            role="radio"
            :aria-checked="shotDose != null && sameDose(shotDose, mg)"
            :class="{ active: shotDose != null && sameDose(shotDose, mg) }"
            :style="{ '--dose': doseColor(mg, drug) }"
            @click="pickDose(mg)"
          >
            {{ formatDose(mg) }}
          </button>
        </div>
        <p v-if="shotDose != null && shotDose < MIN_LABELED_DOSE_MG" class="fine">2,5 мг — минимальная доза.</p>
      </div>
      <SiteFields v-model:zone="zone" v-model:side="side" />
      <button
        v-if="pen && profile.showClicks"
        class="memo-link sheet-fold"
        type="button"
        :aria-expanded="dialOpen"
        @click="dialOpen = !dialOpen"
      >
        <span>
          <strong>Сколько крутить</strong>
          <span class="muted">{{ dialLine }}</span>
        </span>
        <Icon name="chevron" :size="20" />
      </button>
      <DialPanel v-if="pen && profile.showClicks && dialOpen" />
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="btn" type="submit">Отметить</button>
    </form>
  </BottomSheet>
</template>
