<script setup lang="ts">
import { computed } from 'vue'
import { useMeasurementsStore } from '../stores/measurements'
import { useProfileStore } from '../stores/profile'
import { useWeightsStore } from '../stores/weights'
import { bodyFat, type BodyFatInput } from '../utils/body-fat'

const profile = useProfileStore()
const weights = useWeightsStore()
const measurements = useMeasurementsStore()

const current = computed(() => {
  const measures: BodyFatInput['measures'] = {}
  for (const item of measurements.items) {
    const latest = measurements.latestOf(item.kind)
    if (latest) measures[item.kind] = latest.cm
  }
  return bodyFat({
    sex: profile.sex,
    age: profile.age,
    heightCm: profile.heightCm,
    weightKg: weights.latest?.kg ?? null,
    measures,
  })
})
</script>

<template>
  <section class="card">
    <h2>Примерный процент жира</h2>
    <template v-if="current.percent != null">
      <p class="latest__value nums">примерно {{ Math.round(current.percent) }}<span>%</span></p>
      <p v-if="current.category" class="note">{{ current.category }}</p>
      <p class="fine">Среднее по замерам. Отдельный метод может разойтись примерно на 3 пункта.</p>
    </template>
    <p v-else class="muted">
      <template v-if="current.missing.length">Чтобы посчитать, не хватает: {{ current.missing.join(', ') }}.</template>
      <template v-else>По этим замерам формула не считается.</template>
    </p>
  </section>
</template>
