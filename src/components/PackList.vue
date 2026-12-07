<script setup lang="ts">
import type { Drug } from '../content/drugs'
import { packImage } from '../content/drugs'
import { doseColor, formatDose, sameDose } from '../utils/doses'

defineProps<{
  drug: Drug
  doses: readonly number[]
  selected: number | null
  label: string
}>()

const emit = defineEmits<{ pick: [mg: number] }>()
</script>

<template>
  <div class="pack-list" role="radiogroup" :aria-label="label">
    <button
      v-for="mg in doses"
      :key="mg"
      type="button"
      role="radio"
      :aria-checked="selected != null && sameDose(selected, mg)"
      :class="{ active: selected != null && sameDose(selected, mg) }"
      :style="{ '--dose': doseColor(mg, drug) }"
      @click="emit('pick', mg)"
    >
      <img v-if="packImage(drug, mg)" :src="packImage(drug, mg) ?? undefined" alt="" />
      <span class="pack-list__dose">{{ formatDose(mg) }}</span>
    </button>
  </div>
</template>
