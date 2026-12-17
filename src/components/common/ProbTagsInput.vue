<template>
  <n-dynamic-tags v-model:value="tags" />
</template>

<script setup lang="ts">
import { NDynamicTags } from 'naive-ui'

const tags = defineModel<string[]>({ default: () => [] })
</script>
