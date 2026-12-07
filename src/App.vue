<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import BottomNav from './components/BottomNav.vue'
import InstallHint from './components/InstallHint.vue'
import ToastHost from './components/ToastHost.vue'
import { useNow } from './composables/useNow'
import { useToast } from './composables/useToast'
import { drugById } from './content/drugs'
import { STORAGE_FAILED_EVENT, takeStorageNotice } from './plugins/persist'
import { syncDoseReminder } from './plugins/reminder'
import { useInjectionsStore } from './stores/injections'
import { useProfileStore } from './stores/profile'
import { nextFutureDose } from './utils/dose'
import { doseColor } from './utils/doses'

const route = useRoute()
const profile = useProfileStore()
const injections = useInjectionsStore()
const now = useNow()
const toast = useToast()

function showStorageFailure() {
  toast.show('Не удалось сохранить данные на устройство.')
}

function onStorageFailed() {
  takeStorageNotice()
  showStorageFailure()
}

onMounted(() => {
  window.addEventListener(STORAGE_FAILED_EVENT, onStorageFailed)
  if (takeStorageNotice()) showStorageFailure()
})

onUnmounted(() => {
  window.removeEventListener(STORAGE_FAILED_EVENT, onStorageFailed)
})

const showNav = computed(
  () => route.name === 'home' || route.name === 'injections' || route.name === 'body' || route.name === 'instructions' || route.name === 'preferences',
)

watch(
  () => [profile.doseMg, profile.drugId] as const,
  ([mg, drugId]) => {
    document.documentElement.style.setProperty('--accent', doseColor(mg, drugById(drugId)))
  },
  { immediate: true },
)

watch(
  () => {
    const at = nextFutureDose(injections.nextAt, now.value)
    return `${at?.getTime() ?? 'none'}|${profile.drugId ?? ''}`
  },
  (key) => {
    const splitAt = key.indexOf('|')
    const timePart = key.slice(0, splitAt)
    const drug = key.slice(splitAt + 1)
    const time = timePart === 'none' ? null : Number(timePart)
    void syncDoseReminder(time == null ? null : new Date(time), drugById(drug)?.name)
  },
  { immediate: true },
)
</script>

<template>
  <div class="shell" :class="{ 'shell--nav': showNav }">
    <InstallHint />
    <RouterView />
    <BottomNav v-if="showNav" />
    <ToastHost />
  </div>
</template>
