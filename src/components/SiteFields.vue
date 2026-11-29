<script setup lang="ts">
import type { ShotSide, ShotZone } from '../types'
import { SHOT_SIDES, SHOT_ZONES, ZONE_LABELS } from '../utils/sites'

const zone = defineModel<ShotZone | null>('zone', { required: true })
const side = defineModel<ShotSide | null>('side', { required: true })
</script>

<template>
  <div class="field">
    <span id="site-zone">Место</span>
    <div class="segments segments--3" role="radiogroup" aria-labelledby="site-zone">
      <button
        v-for="item in SHOT_ZONES"
        :key="item"
        type="button"
        role="radio"
        :aria-checked="zone === item"
        :class="{ active: zone === item }"
        @click="zone = item"
      >
        {{ ZONE_LABELS[item] }}
      </button>
    </div>
  </div>
  <div class="field">
    <span id="site-side">Сторона</span>
    <div class="segments" role="radiogroup" aria-labelledby="site-side">
      <button
        v-for="item in SHOT_SIDES"
        :key="item"
        type="button"
        role="radio"
        :aria-checked="side === item"
        :class="{ active: side === item }"
        @click="side = item"
      >
        {{ item === 'left' ? 'Слева' : 'Справа' }}
      </button>
    </div>
  </div>
</template>
