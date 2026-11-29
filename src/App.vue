<script setup lang="ts">
import { computed, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import BottomNav from './components/BottomNav.vue'
import InstallHint from './components/InstallHint.vue'
import ToastHost from './components/ToastHost.vue'
import { syncDoseReminder } from './plugins/reminder'
import { useInjectionsStore } from './stores/injections'
import { useProfileStore } from './stores/profile'
import { doseColor } from './utils/doses'

const route = useRoute()
const profile = useProfileStore()
const injections = useInjectionsStore()
const showNav = computed(
  () => route.name === 'home' || route.name === 'injections' || route.name === 'body' || route.name === 'instructions' || route.name === 'preferences',
)

watch(
  () => profile.doseMg,
  (mg) => {
    document.documentElement.style.setProperty('--accent', doseColor(mg))
  },
  { immediate: true },
)

watch(
  () => injections.nextAt?.getTime() ?? null,
  (time) => {
    void syncDoseReminder(time == null ? null : new Date(time))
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
