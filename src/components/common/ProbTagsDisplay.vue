<template>
  <n-flex v-if="tags.length" class="prob-tags" :size="4" :wrap="true">
    <n-tag v-for="tag in tags" :key="tag" class="prob-tags__item" size="small" :bordered="false">
      {{ tag }}
    </n-tag>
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
  align-items: flex-start;
  max-width: 100%;
  min-width: 0;
}

.prob-tags__item {
  max-width: 100%;
  white-space: normal;
  overflow-wrap: anywhere;
  line-height: 1.4;
}
</style>
