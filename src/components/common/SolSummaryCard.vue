<template>
  <n-card size="small" class="sol-summary-card" title="题解概要">
    <n-descriptions
      class="sol-summary-card__summary"
      :column="1"
      label-placement="left"
      label-align="right"
      content-class="sol-summary-card__summary-value"
      separator=""
      size="small"
    >
      <n-descriptions-item label="创建时间">
        <n-tooltip>
          <template #trigger>
            <span>{{ formatRelativeTime(createdAt) }}</span>
          </template>
          {{ formatAbsoluteTime(createdAt) }}
        </n-tooltip>
      </n-descriptions-item>
      <n-descriptions-item label="最后修改">
        <n-tooltip>
          <template #trigger>
            <span>{{ formatRelativeTime(updatedAt) }}</span>
          </template>
          {{ formatAbsoluteTime(updatedAt) }}
        </n-tooltip>
      </n-descriptions-item>
    </n-descriptions>
  </n-card>
</template>

<script setup lang="ts">
import {
  NCard,
  NDescriptions,
  NDescriptionsItem,
  NTooltip,
} from 'naive-ui'

import { formatAbsoluteTime, formatRelativeTime } from '@/utils/datetime'

defineProps<{
  createdAt: string
  updatedAt: string
}>()
</script>

<style scoped>
.sol-summary-card :deep(.n-card-header) {
  font-family: var(--font-sans);
}

.sol-summary-card__summary :deep(.n-descriptions-table-content__label) {
  display: inline-block;
  font-family: var(--font-sans);
  font-weight: 700;
  width: 5.5em;
  padding-right: 12px;
  text-align: right;
  vertical-align: top;
}

.sol-summary-card__summary :deep(.n-descriptions-table-content) {
  width: 100%;
}

.sol-summary-card__summary :deep(.n-descriptions-table-content__content),
.sol-summary-card__summary :deep(.sol-summary-card__summary-value) {
  display: inline-block;
  max-width: calc(100% - 6.5em);
  min-width: 0;
  text-align: left;
  vertical-align: top;
  overflow-wrap: anywhere;
}
</style>
