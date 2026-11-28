import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { ActivityEntry, ActivityLevel } from '../types'
import { isActivityLevel } from '../utils/activity'
import { compareEntries } from '../utils/weight'

export const useActivityStore = defineStore('activity', () => {
  const items = ref<ActivityEntry[]>([])

  function sortedDesc(): ActivityEntry[] {
    return [...items.value].sort((a, b) => compareEntries(b, a))
  }

  function add(at: string, level: ActivityLevel) {
    if (!isActivityLevel(level)) return
    items.value.push({
      id: crypto.randomUUID(),
      at,
      level,
      createdAt: new Date().toISOString(),
    })
  }

  function update(id: string, at: string, level: ActivityLevel) {
    const entry = items.value.find((item) => item.id === id)
    if (!entry || !isActivityLevel(level)) return
    entry.at = at
    entry.level = level
  }

  function remove(id: string) {
    items.value = items.value.filter((item) => item.id !== id)
  }

  return { items, sortedDesc, add, update, remove }
})
