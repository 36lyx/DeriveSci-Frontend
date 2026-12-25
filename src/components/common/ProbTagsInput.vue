<template>
  <n-select
    v-model:value="tags"
    class="prob-tags-input"
    multiple
    filterable
    tag
    clearable
    :options="options"
    :loading="loading"
    :placeholder="placeholder"
    max-tag-count="responsive"
    @focus="ensureLoaded"
  />
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { NSelect } from 'naive-ui'
import type { SelectOption } from 'naive-ui'

import { fetchTagList } from '@/api/modules/tags'

/** Tag titles selected by the user (may include newly typed names). */
const tags = defineModel<string[]>({ default: () => [] })

withDefaults(
  defineProps<{
    placeholder?: string
  }>(),
  {
    placeholder: '输入或选择标签',
  },
)

const loading = ref(false)
const loaded = ref(false)
/** Existing tag titles from the server catalog. */
const catalog = ref<string[]>([])

const options = computed<SelectOption[]>(() => {
  const titles = new Set<string>([...catalog.value, ...tags.value])
  return [...titles]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'zh-CN'))
    .map((title) => ({ label: title, value: title }))
})

async function ensureLoaded() {
  if (loaded.value || loading.value) return
  loading.value = true
  try {
    const res = await fetchTagList()
    catalog.value = res.data.tags.map((tag) => tag.title).filter(Boolean)
    loaded.value = true
  } catch {
    // Free-form entry still works if the catalog request fails.
    loaded.value = true
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void ensureLoaded()
})
</script>

<style scoped>
.prob-tags-input {
  width: 100%;
}
</style>
