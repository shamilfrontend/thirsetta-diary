<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AppHeader from '../components/AppHeader.vue'
import BottomSheet from '../components/BottomSheet.vue'
import Icon from '../components/Icon.vue'
import { useProfileStore } from '../stores/profile'
import { parseDecimal, round1 } from '../utils/number'

const HEIGHT_MIN = 80
const HEIGHT_MAX = 250
const WEIGHT_MIN = 25
const WEIGHT_MAX = 350

type Field = 'height' | 'goal' | 'start'

const router = useRouter()
const profile = useProfileStore()
const field = ref<Field | null>(null)
const draft = ref('')
const error = ref('')

const titles: Record<Field, string> = {
  height: 'Рост',
  goal: 'Желаемый вес',
  start: 'Начальный вес',
}

function shown(kind: Field): string {
  if (kind === 'height') return profile.heightCm == null ? 'Не указано' : `${profile.heightCm.toFixed(1)} см`
  const value = kind === 'goal' ? profile.goalKg : profile.startKg
  return value == null ? 'Не указано' : `${value.toFixed(1)} кг`
}

function open(next: Field) {
  field.value = next
  error.value = ''
  const current = next === 'height' ? profile.heightCm : next === 'goal' ? profile.goalKg : profile.startKg
  draft.value = current == null ? '' : current.toFixed(1)
}

function close() {
  field.value = null
}

function saveWeight(next: 'goal' | 'start') {
  const parsed = parseDecimal(draft.value)
  if (parsed == null) {
    error.value = 'Введите число, например 85.0'
    return
  }
  const kg = round1(parsed)
  if (kg < WEIGHT_MIN || kg > WEIGHT_MAX) {
    error.value = `Допустимо от ${WEIGHT_MIN} до ${WEIGHT_MAX} кг.`
    return
  }
  if (next === 'goal') profile.setGoal(kg)
  else profile.setStart(kg)
  close()
}

function saveHeight() {
  const parsed = parseDecimal(draft.value)
  if (parsed == null) {
    error.value = 'Введите рост, например 176.0'
    return
  }
  const cm = round1(parsed)
  if (cm < HEIGHT_MIN || cm > HEIGHT_MAX) {
    error.value = `Допустимо от ${HEIGHT_MIN} до ${HEIGHT_MAX} см.`
    return
  }
  profile.setHeight(cm)
  close()
}

function save() {
  if (field.value === 'height') saveHeight()
  else if (field.value === 'goal' || field.value === 'start') saveWeight(field.value)
}
</script>

<template>
  <div class="page stack">
    <AppHeader title="Вес" back @back="router.push('/body')" />

    <div class="settings">
      <button class="settings__row" type="button" @click="open('height')">
        <span class="settings__icon"><Icon name="ruler" :size="18" /></span>
        <span>Рост</span>
        <strong :class="{ 'is-empty': profile.heightCm == null }">{{ shown('height') }}</strong>
        <Icon name="chevron" :size="18" />
      </button>
      <button class="settings__row" type="button" @click="open('goal')">
        <span class="settings__icon"><Icon name="flag" :size="18" /></span>
        <span>Желаемый вес</span>
        <strong :class="{ 'is-empty': profile.goalKg == null }">{{ shown('goal') }}</strong>
        <Icon name="chevron" :size="18" />
      </button>
      <button class="settings__row" type="button" @click="open('start')">
        <span class="settings__icon"><Icon name="scale" :size="18" /></span>
        <span>Начальный вес</span>
        <strong :class="{ 'is-empty': profile.startKg == null }">{{ shown('start') }}</strong>
        <Icon name="chevron" :size="18" />
      </button>
    </div>

    <BottomSheet :open="field != null" :title="field ? titles[field] : ''" @close="close">
      <form class="stack" @submit.prevent="save">
        <label class="field">
          <span>{{ field === 'height' ? 'Рост, см' : 'Вес, кг' }}</span>
          <input v-model="draft" inputmode="decimal" autocomplete="off" />
        </label>
        <p v-if="error" class="error">{{ error }}</p>
        <button class="btn" type="submit">Сохранить</button>
      </form>
    </BottomSheet>
  </div>
</template>
