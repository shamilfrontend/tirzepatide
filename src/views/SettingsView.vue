<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import Icon from '../components/Icon.vue'
import PackList from '../components/PackList.vue'
import { drugById, DRUGS, deviceLabel, packLine } from '../content/drugs'
import { useNow } from '../composables/useNow'
import { useToast } from '../composables/useToast'
import { reminderAvailability } from '../plugins/reminder'
import { useInjectionsStore } from '../stores/injections'
import { useMeasurementsStore } from '../stores/measurements'
import { useProfileStore } from '../stores/profile'
import { useWeightsStore } from '../stores/weights'
import { decodeDiary, emptyDiary, encodeDiary, type DiaryState } from '../utils/backup'
import { formatDayMonth, formatTime, isAfterToday, isDateInput, parseDateOnly, toDateInput, WEEKDAY_NAMES, WEEKDAY_ORDER, WEEKDAY_SCHEDULE } from '../utils/dates'
import { clicksForDose, formatClicks } from '../utils/clicks'
import { courseWeek, nextFutureDose } from '../utils/dose'
import { reminderStatusText } from '../utils/reminder'
import { DOSE_LEVELS, MIN_LABELED_DOSE_MG, doseColor, formatDose, isStoredDose, sameDose } from '../utils/doses'

const router = useRouter()
const toast = useToast()
const profile = useProfileStore()
const injections = useInjectionsStore()
const weights = useWeightsStore()
const measurements = useMeasurementsStore()
const now = useNow()
const fileInput = ref<HTMLInputElement | null>(null)
const pendingImport = ref<DiaryState | null>(null)
const wipeOpen = ref(false)
const reminderStatus = ref('')

onMounted(() => {
  void reminderAvailability().then((kind) => {
    reminderStatus.value = reminderStatusText(kind)
  })
})

const shortDays = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']

const schedule = computed(() => {
  if (profile.doseWeekday == null) return ''
  const day = WEEKDAY_SCHEDULE[profile.doseWeekday] ?? ''
  return profile.doseTime ? `${day} в ${profile.doseTime}` : day
})

const timeValue = computed(() => {
  if (profile.doseTime) return profile.doseTime
  if (injections.last) return formatTime(new Date(injections.last.at))
  return '09:00'
})

const scheduleStatus = computed(() => {
  const slot = injections.nextAt
  if (!slot) return ''
  const stamp = `${formatDayMonth(slot)} · ${formatTime(slot)}`
  if (slot.getTime() > now.value.getTime()) return `Ближайший: ${stamp}`
  const future = nextFutureDose(slot, now.value)
  if (!future) return `Пропущен: ${stamp}`
  return `Пропущен: ${stamp}. Следующее напоминание: ${formatDayMonth(future)} · ${formatTime(future)}`
})

function sentence(text: string): string {
  return text.endsWith('.') ? text : `${text}.`
}

const courseLine = computed(() => {
  const value = profile.courseStart
  if (!value || !isDateInput(value)) return ''
  const formatted = formatDayMonth(parseDateOnly(value))
  if (isAfterToday(value)) return sentence(`Процедуры с ${formatted}`)
  const week = courseWeek(value)
  const course = week == null ? `Процедуры с ${formatted}` : `Процедуры с ${formatted}, ${week}-я неделя`
  return sentence(course)
})

const scheduleNote = computed(() => [courseLine.value, schedule.value ? `Следующие уколы ${schedule.value}.` : ''].filter(Boolean).join(' '))

const drug = computed(() => drugById(profile.drugId))
const pen = computed(() => drug.value?.device === 'pen')

const injectDoses = computed(() => {
  const ladder = [...(drug.value?.dosesMg ?? DOSE_LEVELS)]
  const cap = pen.value && profile.showClicks ? profile.penMg : null
  const available = cap == null ? ladder : ladder.filter((mg) => mg <= cap)
  const current = profile.doseMg
  if (
    current != null
    && isStoredDose(current)
    && profile.showClicks
    && (cap == null || current <= cap)
    && !available.some((mg) => sameDose(mg, current))
  ) {
    available.push(current)
  }
  return available.sort((left, right) => left - right)
})

const dialMath = computed(() => {
  if (drug.value?.device !== 'pen' || profile.penMg == null || profile.doseMg == null) return null
  return clicksForDose(profile.doseMg, profile.penMg, profile.fullClicks)
})

const dialLink = computed(() => {
  const math = dialMath.value
  if (!math) return 'Номинал ручки и щелчки'
  if (math.tooSmall) return 'Меньше одного щелчка'
  return `${formatClicks(math.clicks)} для ${formatDose(math.doseMg)}`
})

function onTime(event: Event) {
  profile.setDoseTime((event.target as HTMLInputElement).value)
}

function onStart(event: Event) {
  profile.setCourseStart((event.target as HTMLInputElement).value)
}

function currentDiary(): DiaryState {
  return {
    profile: {
      heightCm: profile.heightCm,
      goalKg: profile.goalKg,
      startKg: profile.startKg,
      doseWeekday: profile.doseWeekday,
      doseTime: profile.doseTime,
      courseStart: profile.courseStart,
      doseMg: profile.doseMg,
      drugId: profile.drugId,
      penMg: profile.penMg,
      fullClicks: profile.fullClicks,
      showClicks: profile.showClicks,
      sex: profile.sex,
      age: profile.age,
      onboardingDone: profile.onboardingDone,
    },
    injections: { items: injections.items.map((item) => ({ ...item })) },
    weights: { items: weights.items.map((item) => ({ ...item })) },
    measurements: { items: measurements.items.map((item) => ({ ...item })) },
  }
}

function applyDiary(state: DiaryState) {
  profile.$patch({ ...state.profile })
  injections.$patch({ items: state.injections.items.map((item) => ({ ...item })) })
  weights.$patch({ items: state.weights.items.map((item) => ({ ...item })) })
  measurements.$patch({ items: state.measurements.items.map((item) => ({ ...item })) })
}

function downloadDiary() {
  const blob = new Blob([encodeDiary(currentDiary())], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `dnevnik-${toDateInput(new Date())}.json`
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
  toast.show('Копия сохранена')
}

function pickFile() {
  fileInput.value?.click()
}

async function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  let text = ''
  try {
    text = await file.text()
  } catch {
    toast.show('Файл не похож на копию дневника.')
    return
  }
  const decoded = decodeDiary(text)
  if (!decoded.ok) {
    toast.show(decoded.message)
    return
  }
  pendingImport.value = decoded.state
}

function confirmImport() {
  if (!pendingImport.value) return
  const state = pendingImport.value
  applyDiary(state)
  pendingImport.value = null
  toast.show('Данные загружены')
  if (!state.profile.onboardingDone) void router.replace({ name: 'onboarding' })
}

function confirmWipe() {
  applyDiary(emptyDiary())
  wipeOpen.value = false
  toast.show('Данные стёрты')
  void router.replace({ name: 'onboarding' })
}
</script>

<template>
  <div class="page page--nav stack">
    <header class="brand">
      <h1>Настройки</h1>
      <p class="muted">Расписание, препарат и доза</p>
    </header>

    <section class="card">
      <h2>Препарат</h2>
      <div class="dose-list dose-list--stack" role="radiogroup" aria-label="Препарат">
        <button
          v-for="item in DRUGS"
          :key="item.id"
          type="button"
          role="radio"
          :aria-checked="profile.drugId === item.id"
          :class="{ active: profile.drugId === item.id }"
          @click="profile.setDrug(item.id)"
        >
          {{ item.name }}
          <span class="dose-list__note">{{ deviceLabel(item.device) }}</span>
        </button>
      </div>
    </section>

    <section class="card">
      <h2>День укола</h2>
      <p class="muted block">Раз в неделю, в один и тот же день и час.</p>
      <div class="day-list" role="radiogroup" aria-label="День недели для укола">
        <button
          v-for="day in WEEKDAY_ORDER"
          :key="day"
          type="button"
          role="radio"
          :aria-label="WEEKDAY_NAMES[day]"
          :aria-checked="profile.doseWeekday === day"
          :class="{ active: profile.doseWeekday === day }"
          @click="profile.setDoseWeekday(day)"
        >
          {{ shortDays[day] }}
        </button>
      </div>
      <label class="field dose-time">
        <span>Время</span>
        <input type="time" step="60" :value="timeValue" aria-label="Время укола" @change="onTime" />
      </label>
      <label class="field dose-start">
        <span>Начало процедур</span>
        <input
          type="date"
          :value="profile.courseStart ?? ''"
          aria-label="Дата начала процедур"
          @change="onStart"
        />
      </label>
      <p v-if="scheduleNote" class="muted block">{{ scheduleNote }}</p>
      <p v-if="scheduleStatus" class="fine">{{ scheduleStatus }}</p>
      <p v-if="reminderStatus" class="fine">{{ reminderStatus }}</p>
    </section>

    <section v-if="pen" class="card switch-card">
      <div>
        <h2>Расчёт щелчков</h2>
        <p class="muted">Для продвинутых: ручка на руках, своя доза и сколько крутить.</p>
      </div>
      <button
        class="switch"
        :class="{ 'is-on': profile.showClicks }"
        type="button"
        role="switch"
        aria-label="Расчёт щелчков"
        :aria-checked="profile.showClicks"
        @click="profile.setShowClicks(!profile.showClicks)"
      >
        <span class="switch__thumb" />
      </button>
    </section>

    <section v-if="pen && profile.showClicks" class="card">
      <h2>На руках</h2>
      <p class="muted block">Какая ручка {{ drug?.name }} куплена. От её номинала считаются щелчки.</p>
      <PackList
        v-if="drug?.boxes"
        :drug="drug"
        :doses="drug.dosesMg"
        :selected="profile.penMg"
        label="Ручка на руках"
        @pick="profile.setPen"
      />
      <div v-else class="dose-list" role="radiogroup" aria-label="Ручка на руках">
        <button
          v-for="mg in drug?.dosesMg ?? DOSE_LEVELS"
          :key="mg"
          type="button"
          role="radio"
          :aria-checked="profile.penMg != null && sameDose(profile.penMg, mg)"
          :class="{ active: profile.penMg != null && sameDose(profile.penMg, mg) }"
          :style="{ '--dose': doseColor(mg, drug) }"
          @click="profile.setPen(mg)"
        >
          {{ formatDose(mg) }}
        </button>
      </div>
      <p v-if="packLine(drug)" class="fine">{{ packLine(drug) }}</p>
    </section>

    <section class="card">
      <h2>{{ pen && profile.showClicks ? 'Колем' : 'Доза' }}</h2>
      <p class="muted block">
        {{ pen && profile.showClicks ? 'Доза этого укола. Она не больше ручки на руках.' : 'Уровень, который вводите сейчас. Новые уколы записываются с этой дозой.' }}
      </p>
      <p v-if="pen && profile.showClicks && profile.penMg == null" class="muted">Сначала выберите ручку на руках.</p>
      <PackList
        v-else-if="drug?.boxes && !(pen && profile.showClicks)"
        :drug="drug"
        :doses="injectDoses"
        :selected="profile.doseMg"
        label="Доза"
        @pick="profile.setDose"
      />
      <div v-else class="dose-list" role="radiogroup" :aria-label="pen && profile.showClicks ? 'Доза укола' : 'Доза'">
        <button
          v-for="mg in injectDoses"
          :key="mg"
          type="button"
          role="radio"
          :aria-checked="profile.doseMg != null && sameDose(profile.doseMg, mg)"
          :class="{ active: profile.doseMg != null && sameDose(profile.doseMg, mg) }"
          :style="{ '--dose': doseColor(mg, drug) }"
          @click="profile.setDose(mg)"
        >
          {{ formatDose(mg) }}
        </button>
      </div>
      <p v-if="drug?.boxes && !(pen && profile.showClicks) && packLine(drug)" class="fine">{{ packLine(drug) }}</p>
      <p v-if="profile.showClicks && dialMath" class="muted block">Крутить {{ formatClicks(dialMath.clicks) }}.</p>
      <p v-else-if="profile.showClicks && profile.penMg != null && profile.doseMg != null && profile.doseMg > profile.penMg" class="fine">
        На ручке {{ formatDose(profile.penMg) }} нет дозы {{ formatDose(profile.doseMg) }}.
      </p>
      <p v-if="profile.showClicks && profile.doseMg != null && profile.doseMg < MIN_LABELED_DOSE_MG" class="fine">2,5 мг — минимальная доза.</p>
    </section>

    <RouterLink v-if="pen && profile.showClicks" class="card memo-link" to="/dial">
      <span>
        <strong>Сколько крутить</strong>
        <span class="muted">{{ dialLink }}</span>
      </span>
      <Icon name="chevron" :size="20" />
    </RouterLink>

    <section class="card stack">
      <h2>Данные</h2>
      <p class="muted">Копия остаётся у вас. В дневнике нет учётной записи, и на сервер ничего не уходит.</p>
      <button class="btn" type="button" @click="downloadDiary">Скачать копию</button>
      <button class="btn btn--ghost" type="button" @click="pickFile">Загрузить копию</button>
      <button class="btn btn--danger" type="button" @click="wipeOpen = true">Стереть данные</button>
      <input ref="fileInput" hidden type="file" accept="application/json,.json" @change="onFile" />
    </section>

    <RouterLink class="card memo-link" to="/onboarding">
      <span>
        <strong>Памятка перед стартом</strong>
        <span class="muted">Врач, анализы и на что смотреть в курсе</span>
      </span>
      <Icon name="chevron" :size="20" />
    </RouterLink>

    <ConfirmDialog
      :open="pendingImport != null"
      title="Загрузить копию?"
      text="Текущие уколы, вес, замеры и настройки будут заменены."
      confirm-label="Загрузить"
      @close="pendingImport = null"
      @confirm="confirmImport"
    />
    <ConfirmDialog
      :open="wipeOpen"
      title="Стереть данные?"
      text="Уколы, вес, замеры и настройки будут удалены с этого устройства."
      confirm-label="Стереть"
      danger
      @close="wipeOpen = false"
      @confirm="confirmWipe"
    />
  </div>
</template>
