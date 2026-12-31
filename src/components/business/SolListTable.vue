<template>
  <n-card class="sol-list-table" size="small" :content-style="{ padding: 0 }">
    <n-spin :show="loading">
      <n-data-table
        v-if="loading || solutions.length > 0"
        :columns="columns"
        :data="solutions"
        :bordered="false"
        :single-line="false"
        size="small"
        :scroll-x="520"
        :row-key="(row: SolListItem) => `${row.probNo}-${row.solNo}`"
        :row-props="rowProps"
      />
      <n-empty v-else class="sol-list-table__empty" description="暂无" />
    </n-spin>
  </n-card>
</template>

<script setup lang="ts">
import { h } from 'vue'
import { useRouter } from 'vue-router'
import { NCard, NDataTable, NEmpty, NSpin } from 'naive-ui'
import type { DataTableColumns } from 'naive-ui'

import UserLink from '@/components/common/UserLink.vue'
import type { SolListItem } from '@/api/types'

withDefaults(
  defineProps<{
    solutions: SolListItem[]
    loading?: boolean
  }>(),
  {
    loading: false,
  },
)

const router = useRouter()

const columns: DataTableColumns<SolListItem> = [
  {
    title: '题目',
    key: 'probNo',
    width: 100,
    render(row) {
      return h('span', { class: 'sol-list-table__mono' }, row.probNo)
    },
  },
  {
    title: '编号',
    key: 'solNo',
    width: 80,
    render(row) {
      return h('span', { class: 'sol-list-table__mono' }, String(row.solNo))
    },
  },
  {
    title: '标题',
    key: 'title',
    ellipsis: { tooltip: true },
  },
  {
    title: '作者',
    key: 'source',
    width: 160,
    render(row) {
      return h(UserLink, { user: row.source, size: 24 })
    },
  },
]

function rowProps(row: SolListItem) {
  return {
    style: 'cursor: pointer;',
    onClick: () => {
      router.push({
        name: 'Solution',
        params: { probNo: row.probNo, solNo: String(row.solNo) },
      })
    },
  }
}
</script>

<style scoped>
.sol-list-table {
  overflow-x: auto;
}

.sol-list-table :deep(.sol-list-table__mono) {
  font-family: var(--font-mono);
}

.sol-list-table__empty {
  padding: 24px 0;
}
</style>
