<template>
  <n-card class="prob-list-search" title="查询题目" size="small">
    <template v-if="$slots['header-extra']" #header-extra>
      <slot name="header-extra" />
    </template>
    <n-form label-placement="left" label-width="72" :show-feedback="false">
      <n-grid cols="1 s:2" :x-gap="16" :y-gap="12" responsive="screen">
        <n-form-item-gi label="编号">
          <n-input v-model:value="filters.probNo" clearable />
        </n-form-item-gi>
        <n-form-item-gi label="标题">
          <n-input v-model:value="filters.title" clearable />
        </n-form-item-gi>
        <n-form-item-gi label="内容" :span="2">
          <n-input
            v-model:value="filters.statement"
            clearable
            placeholder="按内容查询，需点击查询"
            @keyup.enter="emit('search')"
          />
        </n-form-item-gi>
        <n-form-item-gi v-if="showTagFilter" label="标签">
          <ProbTagsInput v-model="filters.tags" />
        </n-form-item-gi>
        <n-form-item-gi label="来源">
          <n-dynamic-tags v-model:value="filters.sources" />
        </n-form-item-gi>
        <n-form-item-gi label="类型">
          <n-select v-model:value="filters.probType" :options="probTypeOptions" />
        </n-form-item-gi>
        <n-form-item-gi v-if="authStore.isAdmin" label="状态">
          <n-select v-model:value="filters.reviewStatus" :options="reviewStatusOptions" />
        </n-form-item-gi>
      </n-grid>
      <div class="prob-list-search__actions">
        <n-button type="primary" :loading="searching" @click="emit('search')">查询</n-button>
      </div>
    </n-form>
  </n-card>
</template>

<script setup lang="ts">
import {
  NButton,
  NCard,
  NDynamicTags,
  NForm,
  NFormItemGi,
  NGrid,
  NInput,
  NSelect,
} from 'naive-ui'
import type { SelectOption } from 'naive-ui'

import ProbTagsInput from '@/components/common/ProbTagsInput.vue'
import type { ProbListFilters } from '@/composables/useProbListFilter'
import { useAuthStore } from '@/stores/modules/auth'

withDefaults(
  defineProps<{
    searching?: boolean
    /** Hide the tag filter on tag-detail pages (list is already tag-scoped). */
    showTagFilter?: boolean
  }>(),
  {
    searching: false,
    showTagFilter: true,
  },
)

const filters = defineModel<ProbListFilters>('filters', { required: true })

const emit = defineEmits<{
  search: []
}>()

const authStore = useAuthStore()

const probTypeOptions: SelectOption[] = [
  { label: '所有题目', value: 'all' },
  { label: '仅官方题目', value: 'official' },
  { label: '仅非官方题目', value: 'unofficial' },
]

const reviewStatusOptions: SelectOption[] = [
  { label: '所有题目', value: 'all' },
  { label: '待审核的题目', value: 'toreview' },
  { label: '已通过的题目', value: 'accepted' },
  { label: '已拒绝的题目', value: 'rejected' },
]
</script>

<style scoped>
.prob-list-search :deep(.n-card-header),
.prob-list-search :deep(.n-form-item-label) {
  font-family: var(--font-sans);
}

.prob-list-search__actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>
