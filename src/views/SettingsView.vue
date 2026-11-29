<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import Icon from '../components/Icon.vue'
import { useToast } from '../composables/useToast'
import { useInjectionsStore } from '../stores/injections'
import { useMeasurementsStore } from '../stores/measurements'
import { useProfileStore } from '../stores/profile'
import { useWeightsStore } from '../stores/weights'
import { decodeDiary, emptyDiary, encodeDiary, type DiaryState } from '../utils/backup'
import { formatDayMonth, formatTime, isAfterToday, isDateInput, parseDateOnly, toDateInput, WEEKDAY_NAMES, WEEKDAY_ORDER, WEEKDAY_SCHEDULE } from '../utils/dates'
import { courseWeek } from '../utils/dose'
import { DOSE_LEVELS, doseColor, formatDose } from '../utils/doses'

const router = useRouter()
const toast = useToast()
const profile = useProfileStore()
const injections = useInjectionsStore()
const weights = useWeightsStore()
const measurements = useMeasurementsStore()
const fileInput = ref<HTMLInputElement | null>(null)
const pendingImport = ref<DiaryState | null>(null)
const wipeOpen = ref(false)

const shortDays = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']

const schedule = computed(() => {
  if (profile.doseWeekday == null) return ''
  const day = WEEKDAY_SCHEDULE[profile.doseWeekday] ?? ''
  return profile.doseTime ? `${day} в ${profile.doseTime}` : day
})

const timeValue = computed(() => {
  if (profile.doseTime) return profile.doseTime
  if (injections.last) return formatTime(new Date(injections.last.at))
  return '09:00'
})

const nextLabel = computed(() => {
  if (!injections.nextAt) return ''
  return `${formatDayMonth(injections.nextAt)} · ${formatTime(injections.nextAt)}`
})

function sentence(text: string): string {
  return text.endsWith('.') ? text : `${text}.`
}

const courseLine = computed(() => {
  const value = profile.courseStart
  if (!value || !isDateInput(value)) return ''
  const formatted = formatDayMonth(parseDateOnly(value))
  if (isAfterToday(value)) return sentence(`Процедуры с ${formatted}`)
  const week = courseWeek(value)
  const course = week == null ? `Процедуры с ${formatted}` : `Процедуры с ${formatted}, ${week}-я неделя`
  return sentence(course)
})

const scheduleNote = computed(() => [courseLine.value, schedule.value ? `Следующие уколы ${schedule.value}.` : ''].filter(Boolean).join(' '))

function onTime(event: Event) {
  profile.setDoseTime((event.target as HTMLInputElement).value)
}

function onStart(event: Event) {
  profile.setCourseStart((event.target as HTMLInputElement).value)
}

function currentDiary(): DiaryState {
  return {
    profile: {
      heightCm: profile.heightCm,
      goalKg: profile.goalKg,
      startKg: profile.startKg,
      doseWeekday: profile.doseWeekday,
      doseTime: profile.doseTime,
      courseStart: profile.courseStart,
      doseMg: profile.doseMg,
      sex: profile.sex,
      age: profile.age,
      onboardingDone: profile.onboardingDone,
    },
    injections: { items: injections.items.map((item) => ({ ...item })) },
    weights: { items: weights.items.map((item) => ({ ...item })) },
    measurements: { items: measurements.items.map((item) => ({ ...item })) },
  }
}

function applyDiary(state: DiaryState) {
  profile.$patch({ ...state.profile })
  injections.$patch({ items: state.injections.items.map((item) => ({ ...item })) })
  weights.$patch({ items: state.weights.items.map((item) => ({ ...item })) })
  measurements.$patch({ items: state.measurements.items.map((item) => ({ ...item })) })
}

function downloadDiary() {
  const blob = new Blob([encodeDiary(currentDiary())], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `tirzetta-${toDateInput(new Date())}.json`
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
  toast.show('Копия сохранена')
}

function pickFile() {
  fileInput.value?.click()
}

async function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  let text = ''
  try {
    text = await file.text()
  } catch {
    toast.show('Файл не похож на копию дневника.')
    return
  }
  const decoded = decodeDiary(text)
  if (!decoded.ok) {
    toast.show(decoded.message)
    return
  }
  pendingImport.value = decoded.state
}

function confirmImport() {
  if (!pendingImport.value) return
  const state = pendingImport.value
  applyDiary(state)
  pendingImport.value = null
  toast.show('Данные загружены')
  if (!state.profile.onboardingDone) void router.replace({ name: 'onboarding' })
}

function confirmWipe() {
  applyDiary(emptyDiary())
  wipeOpen.value = false
  toast.show('Данные стёрты')
  void router.replace({ name: 'onboarding' })
}
</script>

<template>
  <div class="page page--nav stack">
    <header class="brand">
      <h1>Настройки</h1>
      <p class="muted">Расписание и доза укола Тирзетты</p>
    </header>

    <section class="card">
      <h2>День укола</h2>
      <p class="muted block">Раз в неделю, в один и тот же день и час.</p>
      <div class="day-list" role="radiogroup" aria-label="День недели для укола">
        <button
          v-for="day in WEEKDAY_ORDER"
          :key="day"
          type="button"
          role="radio"
          :aria-label="WEEKDAY_NAMES[day]"
          :aria-checked="profile.doseWeekday === day"
          :class="{ active: profile.doseWeekday === day }"
          @click="profile.setDoseWeekday(day)"
        >
          {{ shortDays[day] }}
        </button>
      </div>
      <label class="field dose-time">
        <span>Время</span>
        <input type="time" step="60" :value="timeValue" aria-label="Время укола" @change="onTime" />
      </label>
      <label class="field dose-start">
        <span>Начало процедур</span>
        <input
          type="date"
          :value="profile.courseStart ?? ''"
          aria-label="Дата начала процедур"
          @change="onStart"
        />
      </label>
      <p v-if="scheduleNote" class="muted block">{{ scheduleNote }}</p>
      <p v-if="nextLabel" class="fine">Ближайший: {{ nextLabel }}</p>
    </section>

    <section class="card">
      <h2>Доза</h2>
      <p class="muted block">Уровень, который вводите сейчас. Новые уколы записываются с этой дозой.</p>
      <div class="dose-list" role="radiogroup" aria-label="Доза Тирзетты">
        <button
          v-for="mg in DOSE_LEVELS"
          :key="mg"
          type="button"
          role="radio"
          :aria-checked="profile.doseMg === mg"
          :class="{ active: profile.doseMg === mg }"
          :style="{ '--dose': doseColor(mg) }"
          @click="profile.setDose(mg)"
        >
          {{ formatDose(mg) }}
        </button>
      </div>
      <p v-if="profile.doseMg != null" class="muted block">
        Сейчас <span class="dose-ink" :style="{ color: doseColor(profile.doseMg) }">{{ formatDose(profile.doseMg) }}</span>.
      </p>
    </section>

    <section class="card stack">
      <h2>Данные</h2>
      <p class="muted">Копия остаётся у вас. В дневнике нет учётной записи, и на сервер ничего не уходит.</p>
      <button class="btn" type="button" @click="downloadDiary">Скачать копию</button>
      <button class="btn btn--ghost" type="button" @click="pickFile">Загрузить копию</button>
      <button class="btn btn--danger" type="button" @click="wipeOpen = true">Стереть данные</button>
      <input ref="fileInput" hidden type="file" accept="application/json,.json" @change="onFile" />
    </section>

    <RouterLink class="card memo-link" to="/onboarding">
      <span>
        <strong>Памятка перед стартом</strong>
        <span class="muted">Врач, анализы и на что смотреть в курсе</span>
      </span>
      <Icon name="chevron" :size="20" />
    </RouterLink>

    <ConfirmDialog
      :open="pendingImport != null"
      title="Загрузить копию?"
      text="Текущие уколы, вес, замеры и настройки будут заменены."
      confirm-label="Загрузить"
      @close="pendingImport = null"
      @confirm="confirmImport"
    />
    <ConfirmDialog
      :open="wipeOpen"
      title="Стереть данные?"
      text="Уколы, вес, замеры и настройки будут удалены с этого устройства."
      confirm-label="Стереть"
      danger
      @close="wipeOpen = false"
      @confirm="confirmWipe"
    />
  </div>
</template>
