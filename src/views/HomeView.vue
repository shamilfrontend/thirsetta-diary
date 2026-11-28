<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useNow } from '../composables/useNow'
import { useInjectionsStore } from '../stores/injections'
import { useMeasurementsStore } from '../stores/measurements'
import { useProfileStore } from '../stores/profile'
import { useWeightsStore } from '../stores/weights'
import { bmiLabel, bmiValue } from '../utils/bmi'
import { bodyFat, type BodyFatInput } from '../utils/body-fat'
import { formatDayMonth, formatTime, isMoreThanDaysAway, timeApart, WEEKDAY_SCHEDULE } from '../utils/dates'
import { cycleRatio, formatDuration, heroNumbers } from '../utils/dose'
import { doseColor, formatDose } from '../utils/doses'
import { MEASURES } from '../utils/measure'
import { lostFromBaseline, remainingToGoal } from '../utils/weight'
import ConfirmDialog from '../components/ConfirmDialog.vue'

const markUrl = `${import.meta.env.BASE_URL}favicon.svg`
const injections = useInjectionsStore()
const profile = useProfileStore()
const weights = useWeightsStore()
const measurements = useMeasurementsStore()
const now = useNow()
const earlyOpen = ref(false)

const apart = computed(() => (injections.nextAt ? timeApart(injections.nextAt, now.value) : null))
const hero = computed(() => (apart.value ? heroNumbers(apart.value) : null))
const ratio = computed(() => {
  if (!injections.nextAt) return 0
  const last = injections.last ? new Date(injections.last.at) : null
  return cycleRatio(last, injections.nextAt, now.value)
})
const scheduleWhen = computed(() => {
  const day = profile.doseWeekday == null ? 'укол раз в неделю' : (WEEKDAY_SCHEDULE[profile.doseWeekday] ?? 'раз в неделю')
  return profile.doseTime ? `${day} в ${profile.doseTime}` : day
})
const ringOffset = computed(() => {
  const length = 2 * Math.PI * 52
  return { length, offset: length * (1 - ratio.value) }
})
const dueSoon = computed(() => Boolean(apart.value && !apart.value.overdue && apart.value.days === 0 && apart.value.hours < 12))
const ringColor = computed(() => (apart.value?.overdue || dueSoon.value ? 'var(--accent)' : 'var(--green)'))

const earlyText = computed(() => {
  if (!injections.nextAt || !apart.value) return ''
  const day = profile.doseWeekday == null ? '' : (WEEKDAY_SCHEDULE[profile.doseWeekday] ?? '')
  const when = [day, profile.doseTime ? `в ${profile.doseTime}` : ''].filter(Boolean).join(' ')
  const plan = when ? `Укол запланирован ${when}.` : 'Следующий укол обычно через 7 дней.'
  return `${plan} До него ещё ${formatDuration(apart.value)}. Отметить укол сейчас?`
})

const baseline = computed(() => profile.startKg ?? weights.sortedAsc[0]?.kg ?? null)
const lost = computed(() => {
  if (baseline.value == null || !weights.latest) return null
  return lostFromBaseline(baseline.value, weights.latest.kg)
})
const left = computed(() => {
  if (baseline.value == null || profile.goalKg == null || !weights.latest) return null
  return remainingToGoal(baseline.value, profile.goalKg, weights.latest.kg)
})
const bmi = computed(() => {
  if (profile.heightCm == null || !weights.latest) return null
  const value = bmiValue(weights.latest.kg, profile.heightCm)
  if (value == null) return null
  return { value, label: bmiLabel(value) }
})
const fat = computed(() => {
  const measures: BodyFatInput['measures'] = {}
  for (const item of MEASURES) {
    const latest = measurements.latestOf(item.id)
    if (latest) measures[item.id] = latest.cm
  }
  return bodyFat({
    sex: profile.sex,
    age: profile.age,
    heightCm: profile.heightCm,
    weightKg: weights.latest?.kg ?? null,
    measures,
  })
})

function amount(value: number | null | undefined, unit: string): string {
  if (value == null) return '—'
  const rounded = Math.round(value * 10) / 10
  const text = Math.abs(rounded).toFixed(1)
  if (rounded < 0) return `−${text} ${unit}`
  return `${text} ${unit}`
}

function markNow() {
  if (injections.nextAt && isMoreThanDaysAway(injections.nextAt, now.value, 2)) {
    earlyOpen.value = true
    return
  }
  injections.add(new Date())
}

function confirmEarly() {
  injections.add(new Date())
  earlyOpen.value = false
}
</script>

<template>
  <div class="page page--nav stack">
    <header class="brand brand--mark">
      <img class="brand__mark" :src="markUrl" alt="" width="64" height="64" />
      <div class="brand__copy">
        <h1>Дневник Тирзетты</h1>
        <p class="muted">
          Тирзепатид
          <template v-if="profile.doseMg != null">
            · <span class="dose-ink" :style="{ color: doseColor(profile.doseMg) }">{{ formatDose(profile.doseMg) }}</span>
          </template>
          · {{ scheduleWhen }}
        </p>
      </div>
    </header>

    <section v-if="injections.nextAt && hero" class="card hero" :class="{ 'hero--due': apart?.overdue }">
      <p class="hero__status">{{ apart?.overdue ? 'Пора сделать укол' : 'До следующего укола' }}</p>
      <div class="ring-wrap">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" class="ring__track" />
          <circle
            cx="60"
            cy="60"
            r="52"
            class="ring__value"
            :stroke="ringColor"
            :stroke-dasharray="ringOffset.length"
            :stroke-dashoffset="ringOffset.offset"
          />
        </svg>
        <div class="ring-copy">
          <p class="ring-copy__amount nums">{{ hero.amount }}</p>
          <p class="ring-copy__unit">{{ hero.unit }}</p>
          <p v-if="hero.secondary" class="ring-copy__secondary">{{ hero.secondary }}</p>
        </div>
      </div>
      <p class="hero__date">
        {{ apart?.overdue ? 'Срок был' : 'Следующий' }}
        · {{ formatDayMonth(injections.nextAt) }} · {{ formatTime(injections.nextAt) }}
      </p>
      <p v-if="apart?.overdue" class="hero__overdue">
        {{ apart.days === 0 && apart.hours === 0 && apart.minutes === 0 ? 'Срок только что наступил' : `Просрочено на ${formatDuration(apart)}` }}
      </p>
    </section>

    <button class="btn" type="button" @click="markNow">Укол сделан</button>

    <div class="stats stats--home">
      <RouterLink class="card stat" to="/injections">
        <p class="muted">Сделано уколов</p>
        <p class="stat__value nums">{{ injections.count }}</p>
      </RouterLink>
      <section class="card stat">
        <p class="muted">Ушло веса</p>
        <p class="stat__value nums" :class="{ 'delta--down': (lost?.kg ?? 0) > 0, 'delta--up': (lost?.kg ?? 0) < 0 }">
          {{ amount(lost?.kg, 'кг') }}
        </p>
        <p class="stat__sub nums">{{ amount(lost?.percent, '%') }}</p>
      </section>
      <section class="card stat">
        <p class="muted">До цели</p>
        <p class="stat__value nums">{{ amount(left?.kg, 'кг') }}</p>
        <p class="stat__sub nums">{{ left ? `${left.percent}%` : '—' }}</p>
      </section>
      <section class="card stat">
        <p class="muted">ИМТ</p>
        <p class="stat__value nums">{{ bmi ? bmi.value.toFixed(1) : '—' }}</p>
        <p v-if="bmi" class="stat__sub">{{ bmi.label }}</p>
      </section>
      <section class="card stat">
        <p class="muted">Процент жира</p>
        <p class="stat__value nums">{{ fat.percent == null ? '—' : `${Math.round(fat.percent)}%` }}</p>
        <p v-if="fat.category" class="stat__sub">{{ fat.category }}</p>
      </section>
    </div>

    <ConfirmDialog
      :open="earlyOpen"
      title="Отметить раньше?"
      :text="earlyText"
      confirm-label="Отметить"
      @close="earlyOpen = false"
      @confirm="confirmEarly"
    />
  </div>
</template>
