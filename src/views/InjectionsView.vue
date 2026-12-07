<script setup lang="ts">
import { computed, ref } from 'vue'
import { drugById } from '../content/drugs'
import type { Injection, ShotSide, ShotZone } from '../types'
import { useNow } from '../composables/useNow'
import { useInjectionsStore } from '../stores/injections'
import { useProfileStore } from '../stores/profile'
import { formatDayMonth, formatTime, isDateInput, parseDateOnly, toDateInput } from '../utils/dates'
import { parseClock } from '../utils/dose'
import { DOSE_LEVELS, MIN_LABELED_DOSE_MG, doseChoices, doseColor, formatDose, isStoredDose, sameDose } from '../utils/doses'
import { plural } from '../utils/plural'
import { formatSite } from '../utils/sites'
import BottomSheet from '../components/BottomSheet.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import ShotPrompt from '../components/ShotPrompt.vue'
import SiteFields from '../components/SiteFields.vue'

const injections = useInjectionsStore()
const profile = useProfileStore()
const now = useNow()
const marks = ref<InstanceType<typeof ShotPrompt> | null>(null)
const pendingDelete = ref<Injection | null>(null)
const editing = ref<Injection | null>(null)
const editDate = ref('')
const editTime = ref('')
const editDose = ref<number | null>(null)
const editZone = ref<ShotZone | null>(null)
const editSide = ref<ShotSide | null>(null)
const editError = ref('')

const editDoses = computed(() => doseChoices(
  drugById(profile.drugId)?.dosesMg ?? DOSE_LEVELS,
  profile.showClicks ? [profile.doseMg, editing.value?.mg] : [editing.value?.mg],
))

const deleteText = computed(() => {
  if (!pendingDelete.value) return ''
  const date = new Date(pendingDelete.value.at)
  return `Отметка за ${formatDayMonth(date)}, ${formatTime(date)} будет удалена.`
})

function markNow() {
  marks.value?.markNow()
}

function confirmDelete() {
  if (!pendingDelete.value) return
  injections.remove(pendingDelete.value.id)
  pendingDelete.value = null
}

function openEdit(item: Injection) {
  const date = new Date(item.at)
  editing.value = item
  editDate.value = toDateInput(date)
  editTime.value = formatTime(date)
  editDose.value = item.mg != null && isStoredDose(item.mg) ? item.mg : null
  editZone.value = item.zone ?? null
  editSide.value = item.side ?? null
  editError.value = ''
}

const drug = computed(() => drugById(profile.drugId))

function drugLabel(id: string | undefined): string {
  if (!id) return ''
  return drugById(id)?.name ?? ''
}

function doseInk(mg: number, drugId: string | undefined): string {
  return doseColor(mg, drugById(drugId) ?? drug.value)
}

function saveEdit() {
  if (!editing.value) return
  if (!isDateInput(editDate.value)) {
    editError.value = 'Укажите дату укола.'
    return
  }
  const clock = parseClock(editTime.value.slice(0, 5))
  if (!clock) {
    editError.value = 'Укажите время укола.'
    return
  }
  const at = parseDateOnly(editDate.value)
  at.setHours(clock.hours, clock.minutes, 0, 0)
  if (at.getTime() > now.value.getTime()) {
    editError.value = 'Дата и время не могут быть в будущем.'
    return
  }
  const site = editZone.value && editSide.value ? { zone: editZone.value, side: editSide.value } : null
  if ((editZone.value == null) !== (editSide.value == null)) {
    editError.value = 'Укажите и место, и сторону.'
    return
  }
  injections.update(editing.value.id, at, editDose.value, site)
  editing.value = null
}
</script>

<template>
  <div class="page page--nav stack">
    <header class="brand">
      <h1>Уколы</h1>
      <p class="muted">История отметок</p>
    </header>

    <button class="btn" type="button" @click="markNow">Укол сделан</button>
    <ShotPrompt ref="marks" />

    <section v-if="injections.count === 0" class="card">
      <h2>Уколов пока нет</h2>
      <p class="muted">Отметьте укол. Дату можно поставить задним числом и указать дозу.</p>
    </section>

    <section v-else class="card">
      <h2>История</h2>
      <ul class="entries">
        <li v-for="item in injections.sorted" :key="item.id" class="entry">
          <div>
            <p class="entry__title">{{ formatDayMonth(new Date(item.at)) }}</p>
            <p class="muted">
              {{ formatTime(new Date(item.at)) }}
              <template v-if="drugLabel(item.drugId)">
                · {{ drugLabel(item.drugId) }}
              </template>
              <template v-if="item.mg != null">
                · <span class="dose-ink" :style="{ color: doseInk(item.mg, item.drugId) }">{{ formatDose(item.mg) }}</span>
              </template>
              <template v-if="item.zone && item.side">
                · {{ formatSite(item.zone, item.side) }}
              </template>
            </p>
          </div>
          <div class="entry__actions">
            <button class="text-btn" type="button" @click="openEdit(item)">Изменить</button>
            <button class="text-btn" type="button" @click="pendingDelete = item">Удалить</button>
          </div>
        </li>
      </ul>
      <p class="fine">Всего {{ injections.count }} {{ plural(injections.count, 'укол', 'укола', 'уколов') }}</p>
    </section>

    <BottomSheet :open="editing != null" title="Дата укола" @close="editing = null">
      <form class="stack" @submit.prevent="saveEdit">
        <p class="muted">Самая поздняя отметка считается последним уколом.</p>
        <label class="field">
          <span>Дата</span>
          <input v-model="editDate" type="date" :max="toDateInput(now)" required />
        </label>
        <label class="field">
          <span>Время</span>
          <input v-model="editTime" type="time" step="60" required />
        </label>
        <SiteFields v-model:zone="editZone" v-model:side="editSide" />
        <div class="field">
          <span id="edit-dose-label">Доза</span>
          <div class="dose-list" role="radiogroup" aria-labelledby="edit-dose-label">
            <button
              v-for="mg in editDoses"
              :key="mg"
              type="button"
              role="radio"
              :aria-checked="editDose != null && sameDose(editDose, mg)"
              :class="{ active: editDose != null && sameDose(editDose, mg) }"
              :style="{ '--dose': doseColor(mg, drugById(editing?.drugId) ?? drug) }"
              @click="editDose = mg"
            >
              {{ formatDose(mg) }}
            </button>
          </div>
          <p v-if="editDose != null && editDose < MIN_LABELED_DOSE_MG" class="fine">
            Сейчас {{ formatDose(editDose) }}. 2,5 мг — минимальная доза.
          </p>
        </div>
        <p v-if="editError" class="error">{{ editError }}</p>
        <button class="btn" type="submit">Сохранить</button>
      </form>
    </BottomSheet>

    <ConfirmDialog
      :open="pendingDelete != null"
      title="Удалить укол?"
      :text="deleteText"
      confirm-label="Удалить"
      danger
      @close="pendingDelete = null"
      @confirm="confirmDelete"
    />
  </div>
</template>
