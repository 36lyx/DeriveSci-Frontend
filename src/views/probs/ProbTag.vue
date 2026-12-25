<template>
  <MainLayout>
    <div class="tag-page">
      <n-spin :show="loading && !tag">
        <n-result v-if="error" status="error" :title="error" class="tag-page__error">
          <template #footer>
            <n-button @click="goCollections">返回题集</n-button>
          </template>
        </n-result>

        <div v-else-if="tag" class="tag-page__body">
          <n-card class="tag-page__intro" size="small" :title="tag.title">
            <div v-if="tag.description" class="tag-page__desc">
              <MarkdownBody :source="tag.description" />
            </div>
            <n-text v-else depth="3">暂无描述</n-text>

            <div v-if="tag.parents.length" class="tag-page__related">
              <span class="tag-page__related-label">父标签</span>
              <ProbTagsDisplay :tags="tag.parents" clickable />
            </div>
            <div v-if="tag.children.length" class="tag-page__related">
              <span class="tag-page__related-label">子标签</span>
              <ProbTagsDisplay :tags="tag.children" clickable />
            </div>
          </n-card>

          <ProbListSearch
            v-model:filters="filters"
            :searching="searching"
            @search="handleSearch"
          />

          <ProbListTable :probs="filteredProbs" :loading="loading" />
        </div>
      </n-spin>
    </div>
  </MainLayout>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NButton, NCard, NResult, NSpin, NText, useMessage } from 'naive-ui'

import MainLayout from '@/layouts/MainLayout.vue'
import MarkdownBody from '@/components/common/MarkdownBody.vue'
import ProbTagsDisplay from '@/components/common/ProbTagsDisplay.vue'
import ProbListSearch from '@/components/business/ProbListSearch.vue'
import ProbListTable from '@/components/business/ProbListTable.vue'
import { searchProbContent } from '@/api/modules/probs'
import { fetchTagDetail, type TagDetail } from '@/api/modules/tags'
import type { ProbListItem } from '@/api/types'
import { usePageTitle } from '@/composables/usePageTitle'
import { useProbListFilter } from '@/composables/useProbListFilter'

const route = useRoute()
const router = useRouter()
const message = useMessage()
const { setPageTitle, clearPageTitle } = usePageTitle()

const loading = ref(false)
const searching = ref(false)
const error = ref('')
const tag = ref<TagDetail | null>(null)
const allProbs = ref<ProbListItem[]>([])

const { filters, filteredProbs, contentMatchedNos } = useProbListFilter(allProbs)

function goCollections() {
  router.push({ name: 'Collection' })
}

async function loadTag(tagId: string) {
  if (!tagId || Number.isNaN(Number(tagId))) {
    error.value = '标签无效'
    tag.value = null
    allProbs.value = []
    return
  }

  loading.value = true
  error.value = ''
  try {
    const res = await fetchTagDetail(tagId)
    tag.value = res.data.tag
    allProbs.value = res.data.probs
    contentMatchedNos.value = null
    filters.statement = ''
    filters.probNo = ''
    filters.title = ''
    filters.tags = []
    filters.sources = []
    filters.probType = 'all'
    filters.reviewStatus = 'all'
    setPageTitle(`标签：${res.data.tag.title}`)
  } catch (err: unknown) {
    const e = err as { msg?: string }
    error.value = e.msg || '加载标签失败'
    tag.value = null
    allProbs.value = []
    clearPageTitle()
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
  } catch (err: unknown) {
    const e = err as { msg?: string }
    message.error(`内容搜索失败：${e.msg || '未知错误'}`)
  } finally {
    searching.value = false
  }
}

watch(
  () => String(route.params.tagId || ''),
  (id) => {
    void loadTag(id)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  clearPageTitle()
})
</script>

<style scoped>
.tag-page {
  box-sizing: border-box;
  width: min(1100px, 100%);
  margin: 0 auto;
  padding: 20px 24px 40px;
}

.tag-page__body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.tag-page__error {
  margin-top: 48px;
}

.tag-page__intro :deep(.n-card-header) {
  font-family: var(--font-sans);
}

.tag-page__desc {
  margin-bottom: 4px;
}

.tag-page__related {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 8px;
  margin-top: 12px;
}

.tag-page__related-label {
  flex-shrink: 0;
  font-family: var(--font-sans);
  font-weight: 600;
  line-height: 24px;
}

@media (max-width: 768px) {
  .tag-page {
    padding: 16px 12px 32px;
  }
}
</style>
