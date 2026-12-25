<template>
  <n-flex v-if="tags.length" class="prob-tags" :size="4" :wrap="true">
    <n-tag
      v-for="tag in tags"
      :key="tag.id"
      class="prob-tags__item"
      :class="{ 'prob-tags__item--clickable': clickable }"
      size="small"
      :bordered="false"
      @click.stop="onTagClick(tag)"
    >
      {{ tag.title }}
    </n-tag>
  </n-flex>
  <n-text v-else depth="3">—</n-text>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { NFlex, NTag, NText } from 'naive-ui'

import type { TagRef } from '@/api/types'

const props = withDefaults(
  defineProps<{
    tags?: TagRef[]
    clickable?: boolean
  }>(),
  {
    tags: () => [],
    clickable: false,
  },
)

const emit = defineEmits<{
  navigate: [tag: TagRef]
}>()

const router = useRouter()

function onTagClick(tag: TagRef) {
  if (!props.clickable) return
  emit('navigate', tag)
  router.push({ name: 'Tag', params: { tagId: String(tag.id) } })
}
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

.prob-tags__item--clickable {
  cursor: pointer;
}

.prob-tags__item--clickable:hover {
  opacity: 0.85;
}
</style>
