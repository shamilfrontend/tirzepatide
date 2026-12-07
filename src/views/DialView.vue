<script setup lang="ts">
import { useRouter } from 'vue-router'
import AppHeader from '../components/AppHeader.vue'
import DialPanel from '../components/DialPanel.vue'

const router = useRouter()
</script>

<template>
  <div class="page stack">
    <AppHeader title="Сколько крутить" back @back="router.back()" />
    <DialPanel />
  </div>
</template>
