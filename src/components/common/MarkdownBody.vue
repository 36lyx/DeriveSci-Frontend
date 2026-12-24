<template>
  <div class="markdown-body" v-html="html" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { renderMarkdown } from '@/utils/markdown'

const props = withDefaults(
  defineProps<{
    source?: string
    imageBasePath?: string
  }>(),
  {
    source: '',
    imageBasePath: '',
  },
)

const html = computed(() => renderMarkdown(props.source, props.imageBasePath))
</script>

<style scoped>
.markdown-body {
  color: inherit;
  background-color: transparent;
}
</style>
