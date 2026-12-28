<template>
  <MainLayout>
    <div class="sol-page">
      <n-spin :show="loading">
        <n-result v-if="error" status="error" :title="error" class="sol-page__error">
          <template #footer>
            <n-button @click="goProblem">返回题目</n-button>
          </template>
        </n-result>

        <div v-else-if="sol" class="sol-page__grid">
          <div class="sol-page__main">
            <n-card size="small" class="sol-page__card">
              <n-flex align="center" :size="12" class="sol-page__author">
                <n-avatar
                  round
                  :size="40"
                  object-fit="cover"
                  :src="sol.source?.avatar || undefined"
                />
                <div>
                  <n-text depth="3" class="sol-page__label">作者</n-text>
                  <div>
                    <a class="sol-page__link" href="#" @click.prevent="noopLink">
                      {{ sol.source?.userName || '未知用户' }}
                    </a>
                  </div>
                </div>
              </n-flex>
            </n-card>

            <n-card size="small" class="sol-page__card" :title="sol.title">
              <MarkdownBody
                class="sol-page__statement"
                :source="sol.content"
                :image-base-path="imageBasePath"
              />
            </n-card>

            <n-card size="small" class="sol-page__card" title="讨论区">
              <CommentSection
                :post-type="1"
                :post-ident="postIdent"
                :image-base-path="imageBasePath"
              />
            </n-card>
          </div>

          <aside class="sol-page__side">
            <SolSummaryCard :created-at="sol.createdAt" :updated-at="sol.updatedAt" />
            <ProbSummaryCard :prob="sol.prob" />
            <n-card size="small" class="sol-page__card" title="更多题解">
              <div v-if="sol.suggested.length" class="sol-page__suggested">
                <button
                  v-for="item in sol.suggested"
                  :key="`${item.probNo}-${item.solNo}`"
                  type="button"
                  class="sol-page__suggested-item"
                  @click="goSolution(item)"
                >
                  <div class="sol-page__suggested-title">{{ item.title }}</div>
                  <n-flex align="center" :size="8" class="sol-page__suggested-meta">
                    <n-avatar
                      round
                      :size="22"
                      object-fit="cover"
                      :src="item.source?.avatar || undefined"
                    />
                    <n-text depth="3">{{ item.source?.userName || '未知用户' }}</n-text>
                  </n-flex>
                </button>
              </div>
              <n-text v-else depth="3">暂无</n-text>
            </n-card>

            <n-card size="small" class="sol-page__card sol-page__actions">
              <n-flex vertical :size="8">
                <n-button block secondary @click="goProblem">
                  <template #icon>
                    <n-icon :component="ArrowBackOutline" />
                  </template>
                  返回题目
                </n-button>
                <n-button v-if="canManage" block secondary @click="goEdit">
                  <template #icon>
                    <n-icon :component="CreateOutline" />
                  </template>
                  编辑题解
                </n-button>
                <n-button
                  v-if="canManage"
                  block
                  secondary
                  type="error"
                  :loading="deleting"
                  @click="handleDelete"
                >
                  <template #icon>
                    <n-icon :component="TrashOutline" />
                  </template>
                  删除题解
                </n-button>
                <n-button v-if="canManage" block secondary @click="goImages">
                  <template #icon>
                    <n-icon :component="ImageOutline" />
                  </template>
                  图片管理
                </n-button>
              </n-flex>
            </n-card>
          </aside>
        </div>
      </n-spin>
    </div>
  </MainLayout>
</template>

<script setup lang="ts">
import { computed, h, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  NAvatar,
  NButton,
  NCard,
  NFlex,
  NIcon,
  NInput,
  NResult,
  NSpin,
  NText,
  useDialog,
  useMessage,
} from 'naive-ui'
import { ArrowBackOutline, CreateOutline, ImageOutline, TrashOutline } from '@vicons/ionicons5'

import MainLayout from '@/layouts/MainLayout.vue'
import CommentSection from '@/components/business/CommentSection.vue'
import MarkdownBody from '@/components/common/MarkdownBody.vue'
import ProbSummaryCard from '@/components/common/ProbSummaryCard.vue'
import SolSummaryCard from '@/components/common/SolSummaryCard.vue'
import { deleteSol, fetchSolDetail } from '@/api/modules/probs'
import type { SolDetail, SolListItem } from '@/api/types'
import { useAuthStore } from '@/stores/modules/auth'
import { usePageTitle } from '@/composables/usePageTitle'

const route = useRoute()
const router = useRouter()
const dialog = useDialog()
const message = useMessage()
const authStore = useAuthStore()
const { setPageTitle, clearPageTitle } = usePageTitle()

const loading = ref(false)
const deleting = ref(false)
const error = ref('')
const sol = ref<SolDetail | null>(null)

const probNo = computed(() => String(route.params.probNo || ''))
const solNo = computed(() => String(route.params.solNo || ''))

const canManage = computed(() => {
  if (!sol.value || !authStore.isLoggedIn) return false
  if (authStore.isAdmin) return true
  return sol.value.source?.uid === authStore.userInfo?.uid
})

const postIdent = computed(() => (sol.value ? `${sol.value.probNo},${sol.value.solNo}` : ''))

const imageBasePath = computed(() =>
  sol.value ? `/api/images/1/${encodeURIComponent(`${sol.value.probNo},${sol.value.solNo}`)}/` : '',
)

function noopLink() {
  // Outbound navigation is intentionally disabled for now.
}

function goProblem() {
  const no = sol.value?.probNo || probNo.value
  if (!no) return
  router.push({ name: 'Problem', params: { probNo: no } })
}

function goEdit() {
  if (!sol.value) return
  router.push({
    name: 'SolutionEdit',
    params: { probNo: sol.value.probNo, solNo: String(sol.value.solNo) },
  })
}

function handleDelete() {
  if (!sol.value) return
  const currentProbNo = sol.value.probNo
  const currentSolNo = sol.value.solNo
  const currentTitle = sol.value.title
  const confirmTitle = ref('')
  const d = dialog.error({
    title: '确认删除题解吗？',
    content: () =>
      h('div', { style: 'display: flex; flex-direction: column; gap: 12px;' }, [
        h(
          'p',
          null,
          `删除后题解「${currentTitle}」及其评论、图片将无法恢复。请输入题解标题以确认。`,
        ),
        h(NInput, {
          placeholder: `请输入 ${currentTitle}`,
          defaultValue: '',
          inputProps: {
            autocomplete: 'off',
            spellcheck: 'false',
          },
          onUpdateValue: (value: string) => {
            confirmTitle.value = value
          },
        }),
      ]),
    positiveText: '确认删除',
    negativeText: '取消',
    closable: false,
    maskClosable: false,
    onPositiveClick: async () => {
      if (confirmTitle.value.trim() !== currentTitle) {
        message.warning('题解标题不一致')
        return false
      }
      d.loading = true
      deleting.value = true
      try {
        await deleteSol(currentProbNo, currentSolNo, confirmTitle.value.trim())
        message.success('题解已删除')
        router.push({ name: 'Problem', params: { probNo: currentProbNo } })
        return true
      } catch (error: unknown) {
        const err = error as { msg?: string }
        message.error(`删除失败：${err.msg || '未知错误'}`)
        return false
      } finally {
        d.loading = false
        deleting.value = false
      }
    },
    onNegativeClick: () => {
      message.info('已取消删除')
    },
  })
}

function goImages() {
  if (!sol.value) return
  router.push({
    name: 'SolutionImages',
    params: {
      probNo: sol.value.probNo,
      solNo: String(sol.value.solNo),
    },
  })
}

function goSolution(item: SolListItem) {
  router.push({
    name: 'Solution',
    params: { probNo: item.probNo, solNo: String(item.solNo) },
  })
}

async function loadSol(no: string, sn: string) {
  if (!no || sn === '' || Number.isNaN(Number(sn))) {
    error.value = '题解编号无效'
    sol.value = null
    return
  }

  loading.value = true
  error.value = ''
  try {
    const res = await fetchSolDetail(no, sn)
    sol.value = res.data
    setPageTitle({
      mono: res.data.probNo,
      text: `题解：${res.data.title}`,
    })
  } catch (err: unknown) {
    const e = err as { msg?: string; code?: string }
    error.value = e.msg || '加载题解失败'
    sol.value = null
    clearPageTitle()
  } finally {
    loading.value = false
  }
}

watch(
  [probNo, solNo],
  ([no, sn]) => {
    void loadSol(no, sn)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  clearPageTitle()
})
</script>

<style scoped>
.sol-page {
  box-sizing: border-box;
  width: min(1200px, 100%);
  margin: 0 auto;
  padding: 20px 24px 40px;
}

.sol-page__error {
  margin-top: 48px;
}

.sol-page__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 16px;
  align-items: start;
}

.sol-page__main,
.sol-page__side {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.sol-page__label {
  display: block;
  font-size: 12px;
  font-family: var(--font-sans);
}

.sol-page__link {
  color: var(--n-text-color);
  font-weight: 600;
  cursor: pointer;
}

.sol-page__link:hover {
  text-decoration: underline;
}

.sol-page__card :deep(.n-card-header) {
  font-family: var(--font-sans);
}

.sol-page__statement {
  min-height: 80px;
}

.sol-page__suggested {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sol-page__suggested-item {
  display: block;
  width: 100%;
  margin: 0;
  padding: 8px 10px;
  border: 1px solid var(--n-border-color);
  border-radius: var(--n-border-radius);
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
  font: inherit;
}

.sol-page__suggested-item:hover {
  background: var(--n-color-hover, rgba(128, 128, 128, 0.08));
}

.sol-page__suggested-title {
  font-weight: 600;
  margin-bottom: 6px;
  overflow-wrap: anywhere;
}

.sol-page__suggested-meta {
  font-size: 12px;
}

@media (max-width: 900px) {
  .sol-page {
    padding: 16px 12px 32px;
  }

  .sol-page__grid {
    grid-template-columns: 1fr;
  }
}
</style>
