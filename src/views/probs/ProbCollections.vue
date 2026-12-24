<template>
  <MainLayout>
    <div class="collections">
      <n-card class="collections__search" title="查询题目" size="small">
        <template v-if="authStore.isLoggedIn" #header-extra>
          <n-button size="small" secondary @click="goUpload">上传题目</n-button>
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
                @keyup.enter="handleSearch"
              />
            </n-form-item-gi>
            <n-form-item-gi label="标签">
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
          <div class="collections__actions">
            <n-button type="primary" :loading="searching" @click="handleSearch">查询</n-button>
          </div>
        </n-form>
      </n-card>

      <n-card class="collections__list" size="small" :content-style="{ padding: 0 }">
        <n-spin :show="loading">
          <n-data-table
            v-if="loading || filteredProbs.length > 0"
            :columns="columns"
            :data="filteredProbs"
            :bordered="false"
            :single-line="false"
            size="small"
            :scroll-x="tableScrollX"
            :row-key="(row: ProbListItem) => row.probNo"
            :row-props="rowProps"
          />
          <n-empty v-else class="collections__empty" description="暂无" />
        </n-spin>
      </n-card>
    </div>
  </MainLayout>
</template>

<script setup lang="ts">
import { computed, h, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  NAvatar,
  NButton,
  NCard,
  NDataTable,
  NDynamicTags,
  NEmpty,
  NFlex,
  NForm,
  NFormItemGi,
  NGrid,
  NInput,
  NSelect,
  NSpin,
  NTag,
  NText,
  useMessage,
} from 'naive-ui'
import type { DataTableColumns, SelectOption } from 'naive-ui'

import MainLayout from '@/layouts/MainLayout.vue'
import ProbTagsDisplay from '@/components/common/ProbTagsDisplay.vue'
import ProbTagsInput from '@/components/common/ProbTagsInput.vue'
import { fetchProbCollections, searchProbContent } from '@/api/modules/probs'
import type { ProbListItem } from '@/api/types'
import { useAuthStore } from '@/stores/modules/auth'

const message = useMessage()
const router = useRouter()
const authStore = useAuthStore()

const loading = ref(false)
const searching = ref(false)
const allProbs = ref<ProbListItem[]>([])
const contentMatchedNos = ref<string[] | null>(null)

const filters = reactive({
  probNo: '',
  title: '',
  statement: '',
  tags: [] as string[],
  sources: [] as string[],
  probType: 'all',
  reviewStatus: 'all',
})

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

function normalize(value: string | null | undefined) {
  return (value || '').toLowerCase().trim()
}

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
        return h(ProbTagsDisplay, { tags: row.tags })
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

function goUpload() {
  router.push({ name: 'ProblemUpload' })
}

const filteredProbs = computed(() => {
  const qNo = normalize(filters.probNo)
  const qTitle = normalize(filters.title)
  const wantTags = filters.tags.map((tag) => normalize(tag)).filter(Boolean)
  const wantSources = filters.sources.map((source) => normalize(source)).filter(Boolean)
  const contentSet = contentMatchedNos.value ? new Set(contentMatchedNos.value) : null

  return allProbs.value.filter((prob) => {
    if (contentSet && !contentSet.has(prob.probNo)) return false
    if (qNo && !normalize(prob.probNo).includes(qNo)) return false
    if (qTitle && !normalize(prob.title).includes(qTitle)) return false

    if (wantTags.length) {
      const have = prob.tags.map((tag) => normalize(tag))
      if (!wantTags.every((tag) => have.includes(tag))) return false
    }

    if (wantSources.length) {
      const sourceName = normalize(prob.source?.userName)
      if (!wantSources.some((source) => sourceName.includes(source))) return false
    }

    if (filters.probType === 'official' && !prob.isOfficial) return false
    if (filters.probType === 'unofficial' && prob.isOfficial) return false

    if (authStore.isAdmin) {
      if (filters.reviewStatus === 'toreview' && prob.reviewStatus !== -1) return false
      if (filters.reviewStatus === 'accepted' && prob.reviewStatus !== 1) return false
      if (filters.reviewStatus === 'rejected' && prob.reviewStatus !== 0) return false
    }

    return true
  })
})

async function loadProbs() {
  loading.value = true
  try {
    const res = await fetchProbCollections()
    allProbs.value = res.data.probs
  } catch (error: unknown) {
    const err = error as { msg?: string }
    message.error(`加载题集失败：${err.msg || '未知错误'}`)
  } finally {
    loading.value = false
  }
}

async function handleSearch() {
  const statement = filters.statement.trim()
  if (!statement) {
    contentMatchedNos.value = null
    return
  }

  searching.value = true
  try {
    const res = await searchProbContent(statement)
    contentMatchedNos.value = res.data.probNos
  } catch (error: unknown) {
    const err = error as { msg?: string }
    message.error(`内容搜索失败：${err.msg || '未知错误'}`)
  } finally {
    searching.value = false
  }
}

watch(
  () => filters.statement,
  (value) => {
    if (!value.trim()) contentMatchedNos.value = null
  },
)

onMounted(loadProbs)
</script>

<style scoped>
.collections {
  box-sizing: border-box;
  width: min(1100px, 100%);
  margin: 0 auto;
  padding: 20px 24px 40px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.collections__search :deep(.n-card-header),
.collections__search :deep(.n-form-item-label) {
  font-family: var(--font-sans);
}

.collections__actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

.collections__list {
  overflow-x: auto;
}

.collections__list :deep(.prob-no) {
  font-family: var(--font-mono);
}

.collections__empty {
  padding: 24px 0;
}

@media (max-width: 768px) {
  .collections {
    padding: 16px 12px 32px;
  }

  .collections__list {
    -webkit-overflow-scrolling: touch;
  }
}
</style>
