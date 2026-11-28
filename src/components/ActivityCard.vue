<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ActivityEntry, ActivityLevel, Period } from '../types'
import { useActivityStore } from '../stores/activity'
import { ACTIVITY_LEVELS, activityLabel, isActivityLevel } from '../utils/activity'
import { formatDayMonth, isAfterToday, isDateInput, parseDateOnly, toDateInput } from '../utils/dates'
import { buildSeries } from '../utils/weight'
import BottomSheet from './BottomSheet.vue'
import ConfirmDialog from './ConfirmDialog.vue'
import Icon from './Icon.vue'
import WeightChart from './WeightChart.vue'

const activity = useActivityStore()
const period = ref<Period>('day')
const editing = ref(false)
const sheetOpen = ref(false)
const editingId = ref<string | null>(null)
const draftLevel = ref<ActivityLevel>(1)
const draftDate = ref(toDateInput(new Date()))
const formError = ref('')
const pendingDelete = ref<ActivityEntry | null>(null)

const periods: { id: Period; label: string }[] = [
  { id: 'day', label: 'День' },
  { id: 'week', label: 'Неделя' },
  { id: 'month', label: 'Месяц' },
]

const entries = computed(() => activity.sortedDesc())
const latest = computed(() => entries.value[0] ?? null)
const today = toDateInput(new Date())
const points = computed(() => buildSeries(
  activity.items.map((entry) => ({ at: entry.at, value: entry.level, createdAt: entry.createdAt })),
  period.value,
))

function deltaAt(index: number): number | null {
  const current = entries.value[index]
  const older = entries.value[index + 1]
  if (!current || !older) return null
  return current.level - older.level
}

function openCreate() {
  editingId.value = null
  draftLevel.value = latest.value?.level ?? 1
  draftDate.value = today
  formError.value = ''
  sheetOpen.value = true
}

function openEdit(entry: ActivityEntry) {
  editingId.value = entry.id
  draftLevel.value = entry.level
  draftDate.value = entry.at
  formError.value = ''
  sheetOpen.value = true
}

function save() {
  if (!isDateInput(draftDate.value)) {
    formError.value = 'Укажите дату.'
    return
  }
  if (isAfterToday(draftDate.value)) {
    formError.value = 'Дата не может быть в будущем.'
    return
  }
  if (!isActivityLevel(draftLevel.value)) return
  if (editingId.value) activity.update(editingId.value, draftDate.value, draftLevel.value)
  else activity.add(draftDate.value, draftLevel.value)
  sheetOpen.value = false
}

function confirmDelete() {
  if (!pendingDelete.value) return
  activity.remove(pendingDelete.value.id)
  pendingDelete.value = null
  if (activity.items.length === 0) editing.value = false
}

function signedLevel(delta: number): string {
  if (delta > 0) return `+${delta}`
  if (delta < 0) return `−${Math.abs(delta)}`
  return '0'
}
</script>

<template>
  <section class="card measure-card">
    <h2>Уровень активности</h2>
    <template v-if="latest">
      <p class="note">{{ activityLabel(latest.level) }}</p>
      <p class="muted">{{ formatDayMonth(parseDateOnly(latest.at)) }}</p>
      <button class="btn" type="button" @click="openCreate">Обновить</button>

      <div class="card__head measure-history">
        <h2>История</h2>
        <button class="icon-chip" type="button" :aria-pressed="editing" aria-label="Редактировать историю активности" @click="editing = !editing">
          <Icon name="pencil" :size="16" />
        </button>
      </div>
      <div class="periods" role="tablist" aria-label="Период графика активности">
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
        unit=""
        :digits="0"
        caption="График уровня активности"
      />
      <p v-if="editing" class="muted block">Измените или удалите запись.</p>
      <ul class="entries">
        <li v-for="(entry, index) in entries" :key="entry.id" class="entry">
          <div>
            <p class="entry__title">{{ activityLabel(entry.level) }}</p>
            <p class="muted">{{ formatDayMonth(parseDateOnly(entry.at)) }}</p>
          </div>
          <div class="entry__side">
            <p v-if="deltaAt(index) != null" class="delta nums">{{ signedLevel(deltaAt(index) ?? 0) }}</p>
            <div v-if="editing" class="entry__actions">
              <button type="button" @click="openEdit(entry)">Изменить</button>
              <button type="button" class="danger" @click="pendingDelete = entry">Удалить</button>
            </div>
          </div>
        </li>
      </ul>
    </template>
    <template v-else>
      <p class="muted block">Пока нет записей об активности.</p>
      <button class="btn" type="button" @click="openCreate">Указать</button>
    </template>

    <BottomSheet :open="sheetOpen" :title="editingId ? 'Изменить активность' : 'Активность'" @close="sheetOpen = false">
      <form class="stack" @submit.prevent="save">
        <div class="field">
          <span id="activity-label">Уровень</span>
          <div class="dose-list dose-list--stack" role="radiogroup" aria-labelledby="activity-label">
            <button
              v-for="item in ACTIVITY_LEVELS"
              :key="item.id"
              type="button"
              role="radio"
              :aria-checked="draftLevel === item.id"
              :class="{ active: draftLevel === item.id }"
              @click="draftLevel = item.id"
            >
              {{ item.label }}
            </button>
          </div>
        </div>
        <label class="field">
          <span>Дата</span>
          <input v-model="draftDate" type="date" :max="today" required />
        </label>
        <p v-if="formError" class="error">{{ formError }}</p>
        <button class="btn" type="submit">Сохранить</button>
      </form>
    </BottomSheet>

    <ConfirmDialog
      :open="pendingDelete != null"
      title="Удалить запись?"
      :text="pendingDelete ? `Активность за ${formatDayMonth(parseDateOnly(pendingDelete.at))} будет удалена.` : ''"
      confirm-label="Удалить"
      danger
      @close="pendingDelete = null"
      @confirm="confirmDelete"
    />
  </section>
</template>
