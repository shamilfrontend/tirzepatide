<script setup lang="ts">
import { computed } from 'vue'
import Icon from '../components/Icon.vue'
import ShotArt from '../components/ShotArt.vue'
import ShotMap from '../components/ShotMap.vue'
import { drugById, packImage, storageLine } from '../content/drugs'
import { injectionChecks, injectionGuideFor } from '../content/injection'
import { useProfileStore } from '../stores/profile'
import { formatDose, isDoseMg } from '../utils/doses'

const profile = useProfileStore()
const drug = computed(() => drugById(profile.drugId))
const guide = computed(() => {
  const current = drug.value
  if (!current) return null
  return injectionGuideFor(current)
})
const packMg = computed(() => {
  const current = drug.value
  if (!current?.boxes) return null
  const mg = current.device === 'pen' && profile.showClicks ? profile.penMg : profile.doseMg
  return mg != null && isDoseMg(mg) ? mg : null
})
const packSrc = computed(() => packImage(drug.value, packMg.value))
const checks = computed(() => {
  if (drug.value?.device !== 'pen') return injectionChecks
  return injectionChecks.map((item, index) => (
    index === 2 ? 'Срок годности не вышел, корпус целый. Для каждого укола — новая игла.' : item
  ))
})
</script>

<template>
  <div class="page page--nav stack">
    <header class="brand">
      <h1>Инструкции</h1>
      <p class="muted">{{ drug ? `${drug.name}: как сделать укол.` : 'Сначала выберите препарат в настройках.' }}</p>
    </header>

    <section v-if="drug && guide" class="card guide">
      <div class="guide__title">
        <span class="guide__icon"><Icon name="syringe" :size="18" /></span>
        <h2>Как колоть</h2>
      </div>
      <p class="muted block">Подкожно, в любое время суток и не привязано к еде. Каждый раз — другое место.</p>
      <img
        v-if="packSrc && packMg != null"
        class="pack-shot"
        :src="packSrc"
        :alt="`Упаковка ${drug.name}, ${formatDose(packMg)}`"
      />
      <ShotMap />

      <div class="guide__block">
        <h3>Перед уколом</h3>
        <ul class="guide__list">
          <li v-for="(item, index) in checks" :key="item">
            <span class="guide__index nums">{{ index + 1 }}</span>
            <span>{{ item }}</span>
          </li>
        </ul>
      </div>

      <div class="guide__block">
        <ul class="guide__list">
          <li v-for="(step, index) in guide.steps" :key="step.text" class="shot-step">
            <span class="shot-step__art">
              <ShotArt :name="step.art" />
              <span class="shot-step__n nums">{{ index + 1 }}</span>
            </span>
            <span>{{ step.text }}</span>
          </li>
        </ul>
        <p v-if="guide.note" class="guide__note">{{ guide.note }}</p>
      </div>

      <p class="fine">{{ storageLine(drug) }}</p>
    </section>
  </div>
</template>
