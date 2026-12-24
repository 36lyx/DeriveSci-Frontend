<template>
  <div :id="id" class="editor-markdown-preview">
    <MarkdownBody :source="source" :image-base-path="imageBasePath" />
  </div>
</template>

<script setup lang="ts">
import { computed, inject, type Ref } from 'vue'

import MarkdownBody from '@/components/common/MarkdownBody.vue'

defineProps<{
  html?: string
  id?: string
  class?: string | string[] | Record<string, boolean>
}>()

const sourceRef = inject<Ref<string> | null>('markdownEditorSource', null)
const imageBasePathRef = inject<Ref<string> | null>('markdownEditorImageBasePath', null)

const source = computed(() => sourceRef?.value ?? '')
const imageBasePath = computed(() => imageBasePathRef?.value ?? '')
</script>

<style scoped>
.editor-markdown-preview {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 10px 20px;
  overflow: auto;
  font-family: var(--font-main);
}
</style>
