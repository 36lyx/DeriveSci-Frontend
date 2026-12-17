<template>
  <n-flex v-if="tags.length" class="prob-tags" :size="4">
    <n-tag v-for="tag in tags" :key="tag" size="small" :bordered="false">{{ tag }}</n-tag>
  </n-flex>
  <n-text v-else depth="3">—</n-text>
</template>

<script setup lang="ts">
import { NFlex, NTag, NText } from 'naive-ui'

withDefaults(
  defineProps<{
    tags?: string[]
  }>(),
  {
    tags: () => [],
  },
)
</script>

<style scoped>
.prob-tags {
  flex-wrap: wrap;
}
</style>
