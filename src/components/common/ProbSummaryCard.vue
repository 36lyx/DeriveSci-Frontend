<template>
  <n-card size="small" class="prob-summary-card" title="题目概要">
    <n-descriptions
      class="prob-summary-card__summary"
      :column="1"
      label-placement="left"
      label-align="right"
      content-class="prob-summary-card__summary-value"
      separator=""
      size="small"
    >
      <n-descriptions-item label="编号">
        <a
          class="prob-summary-card__link prob-summary-card__probno"
          href="#"
          @click.prevent="goProblem"
        >
          {{ prob.probNo }}
        </a>
      </n-descriptions-item>
      <n-descriptions-item label="创建时间">
        <n-tooltip>
          <template #trigger>
            <span>{{ formatRelativeTime(prob.createdAt) }}</span>
          </template>
          {{ formatAbsoluteTime(prob.createdAt) }}
        </n-tooltip>
      </n-descriptions-item>
      <n-descriptions-item label="最后修改">
        <n-tooltip>
          <template #trigger>
            <span>{{ formatRelativeTime(prob.updatedAt) }}</span>
          </template>
          {{ formatAbsoluteTime(prob.updatedAt) }}
        </n-tooltip>
      </n-descriptions-item>
      <n-descriptions-item v-if="prob.tags.length" label="题目标签">
        <ProbTagsDisplay :tags="prob.tags" clickable />
      </n-descriptions-item>
      <n-descriptions-item v-if="prob.isOfficial" label="类型">
        <n-tag size="small" type="info" :bordered="false">官方题目</n-tag>
      </n-descriptions-item>
    </n-descriptions>
  </n-card>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import {
  NCard,
  NDescriptions,
  NDescriptionsItem,
  NTag,
  NTooltip,
} from 'naive-ui'

import ProbTagsDisplay from '@/components/common/ProbTagsDisplay.vue'
import type { ProbSummary } from '@/api/types'
import { formatAbsoluteTime, formatRelativeTime } from '@/utils/datetime'

const props = defineProps<{
  prob: ProbSummary
}>()

const router = useRouter()

function goProblem() {
  router.push({ name: 'Problem', params: { probNo: props.prob.probNo } })
}
</script>

<style scoped>
.prob-summary-card :deep(.n-card-header) {
  font-family: var(--font-sans);
}

.prob-summary-card__link {
  color: var(--n-text-color);
  font-weight: 600;
  cursor: pointer;
}

.prob-summary-card__link:hover {
  text-decoration: underline;
}

.prob-summary-card__summary :deep(.n-descriptions-table-content__label) {
  display: inline-block;
  font-family: var(--font-sans);
  font-weight: 700;
  width: 5.5em;
  padding-right: 12px;
  text-align: right;
  vertical-align: top;
}

.prob-summary-card__summary :deep(.n-descriptions-table-content) {
  width: 100%;
}

.prob-summary-card__summary :deep(.n-descriptions-table-content__content),
.prob-summary-card__summary :deep(.prob-summary-card__summary-value) {
  display: inline-block;
  max-width: calc(100% - 6.5em);
  min-width: 0;
  text-align: left;
  vertical-align: top;
  overflow-wrap: anywhere;
}

.prob-summary-card__probno {
  font-family: var(--font-mono);
}
</style>
