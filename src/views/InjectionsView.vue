<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Injection, ShotSide, ShotZone } from '../types'
import { useNow } from '../composables/useNow'
import { useInjectionsStore } from '../stores/injections'
import { useProfileStore } from '../stores/profile'
import { formatDayMonth, formatTime, isAfterToday, isDateInput, parseDateOnly, toDateInput } from '../utils/dates'
import { parseClock } from '../utils/dose'
import { DOSE_LEVELS, doseColor, earlierDoseIssue, formatDose, isDoseMg, type DoseMg } from '../utils/doses'
import { plural } from '../utils/plural'
import { parseInteger } from '../utils/number'
import { formatSite } from '../utils/sites'
import BottomSheet from '../components/BottomSheet.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import PastDoseFields from '../components/PastDoseFields.vue'
import ShotPrompt from '../components/ShotPrompt.vue'
import SiteFields from '../components/SiteFields.vue'

const injections = useInjectionsStore()
const profile = useProfileStore()
const now = useNow()

const seedOpen = ref(false)
const seedDate = ref(toDateInput(new Date()))
const seedCount = ref('')
const seedDose = ref<DoseMg | null>(profile.doseMg)
const seedEarlier = ref(false)
const seedEarlyDose = ref<DoseMg | null>(null)
const seedEarlyCount = ref('')
const seedError = ref('')
const marks = ref<InstanceType<typeof ShotPrompt> | null>(null)
const pendingDelete = ref<Injection | null>(null)
const editing = ref<Injection | null>(null)
const editDate = ref('')
const editTime = ref('')
const editDose = ref<DoseMg | null>(null)
const editZone = ref<ShotZone | null>(null)
const editSide = ref<ShotSide | null>(null)
const editError = ref('')

const deleteText = computed(() => {
  if (!pendingDelete.value) return ''
  const date = new Date(pendingDelete.value.at)
  return `Отметка за ${formatDayMonth(date)}, ${formatTime(date)} будет удалена.`
})

function openSeed() {
  seedDate.value = toDateInput(new Date())
  seedCount.value = ''
  seedDose.value = profile.doseMg
  seedEarlier.value = false
  seedEarlyDose.value = null
  seedEarlyCount.value = ''
  seedError.value = ''
  seedOpen.value = true
}

function saveSeed() {
  if (injections.count > 0) {
    seedError.value = 'Уколы уже записаны. Новый список их не заменяет.'
    return
  }
  if (!isDateInput(seedDate.value)) {
    seedError.value = 'Укажите дату последнего укола.'
    return
  }
  if (isAfterToday(seedDate.value, now.value)) {
    seedError.value = 'Дата укола не может быть в будущем.'
    return
  }
  const count = parseInteger(seedCount.value)
  if (count == null || count < 1 || count > 200) {
    seedError.value = 'Укажите, сколько уколов уже сделано: от 1 до 200.'
    return
  }
  const issue = earlierDoseIssue(count, seedDose.value, seedEarlier.value, seedEarlyDose.value, seedEarlyCount.value)
  if (issue) {
    seedError.value = issue.message
    return
  }
  const first = parseInteger(seedEarlyCount.value)
  const early = seedEarlier.value && count > 1 && seedEarlyDose.value != null && first != null
    ? { mg: seedEarlyDose.value, count: first }
    : null
  const saved = injections.recordPast(seedDate.value, count, seedDose.value, now.value, early)
  if (!saved) {
    seedError.value = 'Уколы уже записаны. Новый список их не заменяет.'
    return
  }
  seedOpen.value = false
}

function markNow() {
  marks.value?.markNow()
}

function confirmDelete() {
  if (!pendingDelete.value) return
  injections.remove(pendingDelete.value.id)
  pendingDelete.value = null
}

function openEdit(item: Injection) {
  const date = new Date(item.at)
  editing.value = item
  editDate.value = toDateInput(date)
  editTime.value = formatTime(date)
  editDose.value = item.mg != null && isDoseMg(item.mg) ? item.mg : null
  editZone.value = item.zone ?? null
  editSide.value = item.side ?? null
  editError.value = ''
}

function saveEdit() {
  if (!editing.value) return
  if (!isDateInput(editDate.value)) {
    editError.value = 'Укажите дату укола.'
    return
  }
  const clock = parseClock(editTime.value.slice(0, 5))
  if (!clock) {
    editError.value = 'Укажите время укола.'
    return
  }
  const at = parseDateOnly(editDate.value)
  at.setHours(clock.hours, clock.minutes, 0, 0)
  if (at.getTime() > now.value.getTime()) {
    editError.value = 'Дата и время не могут быть в будущем.'
    return
  }
  const site = editZone.value && editSide.value ? { zone: editZone.value, side: editSide.value } : null
  if ((editZone.value == null) !== (editSide.value == null)) {
    editError.value = 'Укажите и место, и сторону.'
    return
  }
  injections.update(editing.value.id, at, editDose.value, site)
  editing.value = null
}
</script>

<template>
  <div class="page page--nav stack">
    <header class="brand">
      <h1>Уколы</h1>
      <p class="muted">История отметок</p>
    </header>

    <button class="btn" type="button" @click="markNow">Добавить укол</button>
    <ShotPrompt ref="marks" />
    <button v-if="injections.count === 0" class="btn btn--ghost" type="button" @click="openSeed">Уже были уколы</button>

    <section v-if="injections.count === 0" class="card">
      <h2>Уколов пока нет</h2>
      <p class="muted">Отметьте первый укол или укажите, сколько уже сделано.</p>
    </section>

    <section v-else class="card">
      <h2>История</h2>
      <ul class="entries">
        <li v-for="item in injections.sorted" :key="item.id" class="entry">
          <div>
            <p class="entry__title">{{ formatDayMonth(new Date(item.at)) }}</p>
            <p class="muted">
              {{ formatTime(new Date(item.at)) }}
              <template v-if="item.mg != null">
                · <span class="dose-ink" :style="{ color: doseColor(item.mg) }">{{ formatDose(item.mg) }}</span>
              </template>
              <template v-if="item.zone && item.side">
                · {{ formatSite(item.zone, item.side) }}
              </template>
            </p>
          </div>
          <div class="entry__actions">
            <button class="text-btn" type="button" @click="openEdit(item)">Изменить</button>
            <button class="text-btn" type="button" @click="pendingDelete = item">Удалить</button>
          </div>
        </li>
      </ul>
      <p class="fine">Всего {{ injections.count }} {{ plural(injections.count, 'укол', 'укола', 'уколов') }}</p>
    </section>

    <BottomSheet :open="seedOpen" title="Уже были уколы" @close="seedOpen = false">
      <form class="stack" @submit.prevent="saveSeed">
        <p class="muted">От даты последнего укола отсчитаем предыдущие по неделям.</p>
        <label class="field">
          <span>Когда был последний укол?</span>
          <input v-model="seedDate" type="date" :max="toDateInput(now)" required />
        </label>
        <label class="field">
          <span>Сколько уже сделано</span>
          <input v-model="seedCount" inputmode="numeric" autocomplete="off" placeholder="6" />
        </label>
        <PastDoseFields
          id-prefix="seed"
          v-model:dose="seedDose"
          v-model:earlier="seedEarlier"
          v-model:early-dose="seedEarlyDose"
          v-model:early-count="seedEarlyCount"
          :total-raw="seedCount"
        />
        <p v-if="seedError" class="error">{{ seedError }}</p>
        <button class="btn" type="submit">Сохранить</button>
      </form>
    </BottomSheet>

    <BottomSheet :open="editing != null" title="Дата укола" @close="editing = null">
      <form class="stack" @submit.prevent="saveEdit">
        <p class="muted">Самая поздняя отметка считается последним уколом.</p>
        <label class="field">
          <span>Дата</span>
          <input v-model="editDate" type="date" :max="toDateInput(now)" required />
        </label>
        <label class="field">
          <span>Время</span>
          <input v-model="editTime" type="time" step="60" required />
        </label>
        <SiteFields v-model:zone="editZone" v-model:side="editSide" />
        <div class="field">
          <span id="edit-dose-label">Доза</span>
          <div class="dose-list" role="radiogroup" aria-labelledby="edit-dose-label">
            <button
              v-for="mg in DOSE_LEVELS"
              :key="mg"
              type="button"
              role="radio"
              :aria-checked="editDose === mg"
              :class="{ active: editDose === mg }"
              :style="{ '--dose': doseColor(mg) }"
              @click="editDose = mg"
            >
              {{ formatDose(mg) }}
            </button>
          </div>
        </div>
        <p v-if="editError" class="error">{{ editError }}</p>
        <button class="btn" type="submit">Сохранить</button>
      </form>
    </BottomSheet>

    <ConfirmDialog
      :open="pendingDelete != null"
      title="Удалить укол?"
      :text="deleteText"
      confirm-label="Удалить"
      danger
      @close="pendingDelete = null"
      @confirm="confirmDelete"
    />
  </div>
</template>
