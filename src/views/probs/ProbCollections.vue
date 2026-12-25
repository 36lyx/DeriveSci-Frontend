<template>
  <MainLayout>
    <div class="collections">
      <ProbListSearch v-model:filters="filters" :searching="searching" @search="handleSearch">
        <template v-if="authStore.isLoggedIn" #header-extra>
          <n-button size="small" secondary @click="goUpload">上传题目</n-button>
        </template>
      </ProbListSearch>

      <ProbListTable :probs="filteredProbs" :loading="loading" />
    </div>
  </MainLayout>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { NButton, useMessage } from 'naive-ui'

import MainLayout from '@/layouts/MainLayout.vue'
import ProbListSearch from '@/components/business/ProbListSearch.vue'
import ProbListTable from '@/components/business/ProbListTable.vue'
import { fetchProbCollections, searchProbContent } from '@/api/modules/probs'
import type { ProbListItem } from '@/api/types'
import { useAuthStore } from '@/stores/modules/auth'
import { useProbListFilter } from '@/composables/useProbListFilter'

const message = useMessage()
const router = useRouter()
const authStore = useAuthStore()

const loading = ref(false)
const searching = ref(false)
const allProbs = ref<ProbListItem[]>([])

const { filters, filteredProbs, contentMatchedNos } = useProbListFilter(allProbs)

function goUpload() {
  router.push({ name: 'ProblemUpload' })
}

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

@media (max-width: 768px) {
  .collections {
    padding: 16px 12px 32px;
  }
}
</style>
