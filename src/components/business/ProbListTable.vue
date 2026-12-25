<template>
  <n-card class="prob-list-table" size="small" :content-style="{ padding: 0 }">
    <n-spin :show="loading">
      <n-data-table
        v-if="loading || probs.length > 0"
        :columns="columns"
        :data="probs"
        :bordered="false"
        :single-line="false"
        size="small"
        :scroll-x="tableScrollX"
        :row-key="(row: ProbListItem) => row.probNo"
        :row-props="rowProps"
      />
      <n-empty v-else class="prob-list-table__empty" description="暂无" />
    </n-spin>
  </n-card>
</template>

<script setup lang="ts">
import { computed, h } from 'vue'
import { useRouter } from 'vue-router'
import {
  NAvatar,
  NCard,
  NDataTable,
  NEmpty,
  NFlex,
  NSpin,
  NTag,
  NText,
} from 'naive-ui'
import type { DataTableColumns } from 'naive-ui'

import ProbTagsDisplay from '@/components/common/ProbTagsDisplay.vue'
import type { ProbListItem } from '@/api/types'
import { useAuthStore } from '@/stores/modules/auth'

withDefaults(
  defineProps<{
    probs: ProbListItem[]
    loading?: boolean
  }>(),
  {
    loading: false,
  },
)

const router = useRouter()
const authStore = useAuthStore()

function reviewStatusLabel(status: number) {
  if (status === -1) return '待审'
  if (status === 0) return '拒绝'
  return '通过'
}

function reviewStatusType(status: number): 'warning' | 'error' | 'success' {
  if (status === -1) return 'warning'
  if (status === 0) return 'error'
  return 'success'
}

const columns = computed<DataTableColumns<ProbListItem>>(() => {
  const cols: DataTableColumns<ProbListItem> = [
    {
      title: '编号',
      key: 'probNo',
      width: 100,
      className: 'prob-no',
      render(row) {
        return h('span', { class: 'prob-no' }, row.probNo)
      },
    },
    {
      title: '名称',
      key: 'title',
      width: 180,
      ellipsis: { tooltip: true },
    },
    {
      title: '标签',
      key: 'tags',
      width: 200,
      render(row) {
        return h(ProbTagsDisplay, {
          tags: row.tags,
          clickable: true,
        })
      },
    },
    {
      title: '来源',
      key: 'source',
      width: 160,
      render(row) {
        if (!row.source) return h(NText, { depth: 3 }, { default: () => '—' })
        return h(
          NFlex,
          { align: 'center', size: 8 },
          {
            default: () => [
              h(NAvatar, {
                round: true,
                size: 24,
                objectFit: 'cover',
                src: row.source?.avatar || undefined,
              }),
              h('span', null, row.source?.userName),
            ],
          },
        )
      },
    },
  ]

  if (authStore.isAdmin) {
    cols.push({
      title: '审核',
      key: 'reviewStatus',
      width: 90,
      render(row) {
        return h(
          NTag,
          {
            size: 'small',
            type: reviewStatusType(row.reviewStatus),
            bordered: false,
          },
          { default: () => reviewStatusLabel(row.reviewStatus) },
        )
      },
    })
  }

  return cols
})

const tableScrollX = computed(() => (authStore.isAdmin ? 730 : 640))

function rowProps(row: ProbListItem) {
  return {
    style: 'cursor: pointer;',
    onClick: () => {
      router.push({ name: 'Problem', params: { probNo: row.probNo } })
    },
  }
}
</script>

<style scoped>
.prob-list-table {
  overflow-x: auto;
}

.prob-list-table :deep(.prob-no) {
  font-family: var(--font-mono);
}

.prob-list-table__empty {
  padding: 24px 0;
}

@media (max-width: 768px) {
  .prob-list-table {
    -webkit-overflow-scrolling: touch;
  }
}
</style>
