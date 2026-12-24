<template>
  <MainLayout>
    <div class="submit-page">
      <n-button class="submit-page__back" secondary @click="goProblem">
        <template #icon>
          <n-icon :component="ArrowBackOutline" />
        </template>
        返回题目
      </n-button>

      <n-spin :show="loading">
        <n-result v-if="error" status="error" :title="error" class="submit-page__error">
          <template #footer>
            <n-button @click="goProblem">返回题目</n-button>
          </template>
        </n-result>

        <div v-else-if="result" class="submit-page__body">
          <n-card v-if="showSubmitter" size="small" class="submit-page__card">
            <UserIdentity :user="result.submitter" label="提交者" @click="noopLink" />
          </n-card>

          <n-card
            v-if="result.testpoints.length > 1"
            size="small"
            class="submit-page__card"
          >
            <n-flex align="center" :size="8">
              <span class="submit-page__label">总体得分</span>
              <span class="submit-page__score" :style="{ color: scoreColor(result.score) }">
                {{ result.score }}
              </span>
              <n-tag
                size="small"
                :type="result.isPassed ? 'success' : 'error'"
                :bordered="false"
              >
                {{ result.isPassed ? '通过' : '未通过' }}
              </n-tag>
            </n-flex>
          </n-card>

          <n-card
            v-for="(tps, index) in result.testpoints"
            :key="index"
            size="small"
            class="submit-page__card"
            :title="result.testpoints.length > 1 ? `小题 ${index + 1}` : '提交结果'"
          >
            <n-descriptions
              class="submit-page__desc"
              :column="1"
              label-placement="left"
              label-align="right"
              separator=""
              size="small"
            >
              <n-descriptions-item label="小题描述">
                <MarkdownBody class="submit-page__md" :source="fieldLabel(index)" />
              </n-descriptions-item>
              <n-descriptions-item label="提交状态">
                <n-flex align="center" :size="6" class="submit-page__tp-row" :wrap="true">
                  <n-tooltip v-for="(status, si) in tps" :key="si">
                    <template #trigger>
                      <n-icon
                        :size="20"
                        :component="statusIcon(status)"
                        :color="statusColor(status)"
                      />
                    </template>
                    {{ statusLabel(status) }}
                  </n-tooltip>
                  <n-text v-if="!tps.length" depth="3">无测试点</n-text>
                </n-flex>
              </n-descriptions-item>
              <n-descriptions-item label="我的答案">
                <pre class="submit-page__raw">{{ rawAnswer(index) }}</pre>
              </n-descriptions-item>
              <n-descriptions-item label="求值结果">
                <MarkdownBody
                  v-if="parsedAnswer(index)"
                  class="submit-page__md"
                  :source="`$${parsedAnswer(index)}$`"
                />
                <n-text v-else depth="3">无法求值</n-text>
              </n-descriptions-item>
              <n-descriptions-item label="我的得分">
                <span
                  class="submit-page__score"
                  :style="{ color: scoreColor(subScore(index)) }"
                >
                  {{ subScore(index) }}
                </span>
              </n-descriptions-item>
            </n-descriptions>
          </n-card>
        </div>
      </n-spin>
    </div>
  </MainLayout>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  NButton,
  NCard,
  NDescriptions,
  NDescriptionsItem,
  NFlex,
  NIcon,
  NResult,
  NSpin,
  NTag,
  NText,
  NTooltip,
  useMessage,
} from 'naive-ui'
import type { Component } from 'vue'
import {
  AlertCircle,
  ArrowBackOutline,
  CheckmarkCircle,
  CloseCircle,
  HelpCircle,
  RemoveCircle,
  Time,
} from '@vicons/ionicons5'

import MainLayout from '@/layouts/MainLayout.vue'
import MarkdownBody from '@/components/common/MarkdownBody.vue'
import UserIdentity from '@/components/common/UserIdentity.vue'
import { fetchSubmission } from '@/api/modules/probs'
import type { ProbSubmitResult, TestpointStatus } from '@/api/types'
import { useAuthStore } from '@/stores/modules/auth'
import { usePageTitle } from '@/composables/usePageTitle'
import { cacheSubmissionResult, readCachedSubmission } from '@/utils/submissionCache'

const route = useRoute()
const router = useRouter()
const message = useMessage()
const authStore = useAuthStore()
const { setPageTitle, clearPageTitle } = usePageTitle()

const loading = ref(false)
const error = ref('')
const result = ref<ProbSubmitResult | null>(null)

const submitId = computed(() => String(route.params.submitId || ''))

const isOwnSubmission = computed(() => {
  const submitter = result.value?.submitter
  const me = authStore.userInfo
  if (!submitter || !me) return false
  return submitter.uid === me.uid
})

const showSubmitter = computed(() => !!result.value && !isOwnSubmission.value)

function applyPageTitle(data: ProbSubmitResult) {
  const own =
    !!data.submitter &&
    !!authStore.userInfo &&
    data.submitter.uid === authStore.userInfo.uid
  setPageTitle({
    mono: data.probNo,
    text: own ? '我的提交' : '提交',
  })
}

function noopLink() {
  // User profile navigation is intentionally disabled for now.
}

function scoreColor(score: number) {
  if (score >= 100) return '#72C040'
  if (score >= 80) return '#E89F3C'
  if (score >= 40) return '#E07B41'
  return '#D75746'
}

function statusIcon(status: TestpointStatus): Component {
  switch (status) {
    case 'CORRECT':
      return CheckmarkCircle
    case 'INCORRECT':
      return CloseCircle
    case 'PARSEERR':
      return AlertCircle
    case 'EVALERR':
      return HelpCircle
    case 'TIMEOUT':
      return Time
    case 'ANSERR':
      return RemoveCircle
    default:
      return HelpCircle
  }
}

function statusColor(status: TestpointStatus) {
  switch (status) {
    case 'CORRECT':
      return '#72C040'
    case 'TIMEOUT':
      return '#E89F3C'
    case 'ANSERR':
      return '#636D88'
    default:
      return '#D75746'
  }
}

function statusLabel(status: TestpointStatus) {
  switch (status) {
    case 'CORRECT':
      return '答案正确'
    case 'INCORRECT':
      return '答案错误'
    case 'PARSEERR':
      return '解析错误'
    case 'EVALERR':
      return '求值错误'
    case 'TIMEOUT':
      return '超时错误'
    case 'ANSERR':
      return '题目标准答案无法解析'
    default:
      return String(status)
  }
}

function fieldLabel(index: number) {
  return result.value?.answerFields?.[index] || `小题 ${index + 1} 的答案`
}

function rawAnswer(index: number) {
  const value = result.value?.rawAnswers?.[index]
  return value == null || value === '' ? '（空）' : value
}

function parsedAnswer(index: number) {
  return result.value?.parsedAnswers?.[index] || null
}

function subScore(index: number) {
  const tps = result.value?.testpoints?.[index] || []
  if (!tps.length) return 0
  const correct = tps.filter((s) => s === 'CORRECT').length
  return Math.floor((100 * correct) / tps.length)
}

function goProblem() {
  const no = result.value?.probNo
  if (no) {
    router.push({ name: 'Problem', params: { probNo: no } })
    return
  }
  router.push({ name: 'Collection' })
}

async function loadResult(id: string) {
  if (!id) {
    error.value = '提交编号无效'
    result.value = null
    return
  }

  const cached = readCachedSubmission(id)
  if (cached) {
    result.value = cached
    error.value = ''
    applyPageTitle(cached)
  }

  loading.value = !cached
  try {
    const res = await fetchSubmission(id)
    result.value = res.data
    cacheSubmissionResult(res.data)
    error.value = ''
    applyPageTitle(res.data)
  } catch (err: unknown) {
    if (!cached) {
      const e = err as { msg?: string }
      error.value = e.msg || '加载提交失败'
      result.value = null
      clearPageTitle()
      message.error(error.value)
    }
  } finally {
    loading.value = false
  }
}

watch(
  submitId,
  (id) => {
    void loadResult(id)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  clearPageTitle()
})
</script>

<style scoped>
.submit-page {
  box-sizing: border-box;
  width: min(900px, 100%);
  margin: 0 auto;
  padding: 20px 24px 40px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.submit-page__back {
  align-self: flex-start;
}

.submit-page__error {
  margin-top: 24px;
}

.submit-page__body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.submit-page__label {
  font-family: var(--font-sans);
  font-weight: 600;
}

.submit-page__card :deep(.n-card-header) {
  font-family: var(--font-sans);
}

.submit-page__score {
  font-family: var(--font-mono);
  font-weight: 700;
  font-size: 18px;
}

.submit-page__desc :deep(.n-descriptions-table-content__label) {
  font-family: var(--font-sans);
  font-weight: 700;
  width: 5.5em;
  padding-right: 12px;
  text-align: right;
  vertical-align: top;
}

.submit-page__desc :deep(.n-descriptions-table-content__content) {
  text-align: left;
  vertical-align: top;
  min-width: 0;
}

.submit-page__raw {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: var(--font-mono);
  font-size: 13px;
}

.submit-page__md :deep(p) {
  margin: 0;
  display: inline;
}

@media (max-width: 768px) {
  .submit-page {
    padding: 16px 12px 32px;
  }
}
</style>
