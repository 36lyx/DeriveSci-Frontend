<template>
  <div
    class="markdown-body"
    :class="{ 'markdown-body--invert-images': isDark }"
    v-html="html"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { renderMarkdown } from '@/utils/markdown'
import { useTheme } from '@/composables/useTheme'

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

const { isDark } = useTheme()
const html = computed(() => renderMarkdown(props.source, props.imageBasePath))
</script>

<style scoped>
/*
 * github-markdown-light/dark supply full chrome (tables, code, etc.).
 * Keep surface transparent so the host card/page background shows through.
 */
.markdown-body {
  color: inherit;
  background-color: transparent !important;
  font-family: var(--font-main);
}

.markdown-body :deep(code),
.markdown-body :deep(pre) {
  font-family: var(--font-mono);
}

.markdown-body :deep(img) {
  display: block;
  max-width: 100%;
  margin: 0 auto;
}

.markdown-body--invert-images :deep(img:not(.avatar):not(.no-invert)) {
  filter: invert(1);
}
</style>
