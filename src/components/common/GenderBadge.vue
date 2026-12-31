<template>
  <span
    v-if="symbol"
    class="gender-badge"
    :title="label"
    :aria-label="label"
  >{{ symbol }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

/** Matches GenderSelect / backend VALID_GENDERS (1–8). */
const GENDERS: Record<number, { symbol: string; label: string }> = {
  1: { symbol: '♂', label: '男性' },
  2: { symbol: '♀', label: '女性' },
  3: { symbol: '⚥', label: '双性' },
  4: { symbol: '⊘', label: '无性' },
  5: { symbol: '⚲', label: '中性' },
  6: { symbol: '☿', label: '流动性别' },
  7: { symbol: '⚧', label: '变性' },
  8: { symbol: '⍟', label: '非二元性别' },
}

const props = defineProps<{
  gender?: number | null
}>()

const entry = computed(() => GENDERS[props.gender ?? 0] ?? null)
const symbol = computed(() => entry.value?.symbol ?? '')
const label = computed(() => entry.value?.label ?? '')
</script>

<style scoped>
.gender-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.25em;
  height: 1.25em;
  padding: 0 0.2em;
  border-radius: 999px;
  font-family: var(--font-sans);
  font-size: 12px;
  line-height: 1;
  background: var(--n-color, #fff);
  box-shadow: 0 0 0 1px rgba(128, 128, 128, 0.35);
}
</style>
