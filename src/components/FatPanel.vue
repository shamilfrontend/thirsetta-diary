<script setup lang="ts">
import { computed, ref } from 'vue'
import { useMeasurementsStore } from '../stores/measurements'
import { useProfileStore } from '../stores/profile'
import { useWeightsStore } from '../stores/weights'
import { bodyFat, bodyFatHistory, type BodyFatInput } from '../utils/body-fat'
import { formatDayMonth, parseDateOnly } from '../utils/dates'
import { signedPercent } from '../utils/number'
import { buildSeries } from '../utils/weight'
import type { Period } from '../types'
import WeightChart from './WeightChart.vue'

const profile = useProfileStore()
const weights = useWeightsStore()
const measurements = useMeasurementsStore()
const period = ref<Period>('day')

const periods: { id: Period; label: string }[] = [
  { id: 'day', label: 'День' },
  { id: 'week', label: 'Неделя' },
  { id: 'month', label: 'Месяц' },
]

function inputNow(): BodyFatInput {
  const measures: BodyFatInput['measures'] = {}
  for (const item of measurements.items) {
    const current = measurements.latestOf(item.kind)
    if (current) measures[item.kind] = current.cm
  }
  return {
    sex: profile.sex,
    age: profile.age,
    heightCm: profile.heightCm,
    weightKg: weights.latest?.kg ?? null,
    measures,
  }
}

const current = computed(() => bodyFat(inputNow()))
const history = computed(() => bodyFatHistory(
  { sex: profile.sex, age: profile.age, heightCm: profile.heightCm },
  weights.items,
  measurements.items,
))
const points = computed(() => buildSeries(
  history.value.map((point) => ({ at: point.at, value: point.percent, createdAt: point.at })),
  period.value,
))

function deltaAt(index: number): number | null {
  const newer = history.value[history.value.length - 1 - index]
  const older = history.value[history.value.length - 2 - index]
  if (!newer || !older) return null
  return Math.round((newer.percent - older.percent) * 10) / 10
}

const listed = computed(() => [...history.value].reverse())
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

    <div class="card__head measure-history">
      <h2>История</h2>
    </div>
    <div class="periods" role="tablist" aria-label="Период графика процента жира">
      <button
        v-for="item in periods"
        :key="item.id"
        type="button"
        role="tab"
        :aria-selected="period === item.id"
        :class="{ active: period === item.id }"
        @click="period = item.id"
      >
        {{ item.label }}
      </button>
    </div>
    <WeightChart
      v-if="points.length"
      :points="points"
      :goal-kg="null"
      unit="%"
      caption="График примерного процента жира"
    />
    <ul v-if="listed.length" class="entries">
      <li v-for="(entry, index) in listed" :key="entry.at" class="entry">
        <div>
          <p class="entry__title nums">{{ entry.percent.toFixed(1) }}%</p>
          <p class="muted">{{ formatDayMonth(parseDateOnly(entry.at)) }}</p>
        </div>
        <p
          v-if="deltaAt(index) != null"
          class="delta nums"
          :class="{
            'delta--down': (deltaAt(index) ?? 0) < 0,
            'delta--up': (deltaAt(index) ?? 0) > 0,
          }"
        >
          {{ signedPercent(deltaAt(index) ?? 0) }}
        </p>
      </li>
    </ul>
    <p v-else class="muted">График появится после первой записи.</p>
  </section>
</template>
