<script setup lang="ts">
import { computed, ref } from 'vue'
import { useNow } from '../composables/useNow'
import { useInjectionsStore } from '../stores/injections'
import { useProfileStore } from '../stores/profile'
import type { ShotSide, ShotZone } from '../types'
import { isMoreThanDaysAway, timeApart, WEEKDAY_SCHEDULE } from '../utils/dates'
import { formatDuration } from '../utils/dose'
import { formatSite, nextSite } from '../utils/sites'
import BottomSheet from './BottomSheet.vue'
import ConfirmDialog from './ConfirmDialog.vue'
import SiteFields from './SiteFields.vue'

const injections = useInjectionsStore()
const profile = useProfileStore()
const now = useNow()
const earlyOpen = ref(false)
const siteOpen = ref(false)
const pendingAt = ref<Date | null>(null)
const zone = ref<ShotZone | null>('abdomen')
const side = ref<ShotSide | null>('left')

const apart = computed(() => (injections.nextAt ? timeApart(injections.nextAt, now.value) : null))
const earlyText = computed(() => {
  if (!injections.nextAt || !apart.value) return ''
  const day = profile.doseWeekday == null ? '' : (WEEKDAY_SCHEDULE[profile.doseWeekday] ?? '')
  const when = [day, profile.doseTime ? `в ${profile.doseTime}` : ''].filter(Boolean).join(' ')
  const plan = when ? `Укол запланирован ${when}.` : 'Следующий укол обычно через 7 дней.'
  return `${plan} До него ещё ${formatDuration(apart.value)}. Отметить укол сейчас?`
})
const siteHint = computed(() => {
  const last = injections.last
  if (last?.zone && last.side) {
    return `В прошлый раз было ${formatSite(last.zone, last.side)}. Сейчас предлагаем другое место.`
  }
  return 'Отметьте место. В следующий раз предложим другое.'
})

function openSite() {
  const suggestion = nextSite(injections.last)
  zone.value = suggestion.zone
  side.value = suggestion.side
  siteOpen.value = true
}

function markNow() {
  pendingAt.value = new Date()
  if (injections.nextAt && isMoreThanDaysAway(injections.nextAt, now.value, 2)) {
    earlyOpen.value = true
    return
  }
  openSite()
}

function confirmEarly() {
  earlyOpen.value = false
  openSite()
}

function confirmSite() {
  if (!pendingAt.value || !zone.value || !side.value) return
  injections.add(pendingAt.value, { zone: zone.value, side: side.value })
  siteOpen.value = false
  pendingAt.value = null
}

defineExpose({ markNow })
</script>

<template>
  <ConfirmDialog
    :open="earlyOpen"
    title="Отметить раньше?"
    :text="earlyText"
    confirm-label="Отметить"
    @close="earlyOpen = false"
    @confirm="confirmEarly"
  />
  <BottomSheet :open="siteOpen" title="Куда сделали укол" @close="siteOpen = false">
    <form class="stack" @submit.prevent="confirmSite">
      <p class="muted">{{ siteHint }}</p>
      <SiteFields v-model:zone="zone" v-model:side="side" />
      <button class="btn" type="submit">Отметить</button>
    </form>
  </BottomSheet>
</template>
