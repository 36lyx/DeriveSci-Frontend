<template>
  <MainLayout>
    <div class="prob-page">
      <n-spin :show="loading">
        <n-result v-if="error" status="error" :title="error" class="prob-page__error">
          <template #footer>
            <n-button @click="goCollections">返回题集</n-button>
          </template>
        </n-result>

        <div v-else-if="prob" class="prob-page__grid">
          <div class="prob-page__main">
            <n-card size="small" class="prob-page__card">
              <UserIdentity :user="prob.source" label="作者" @click="noopLink" />
            </n-card>

            <n-card size="small" class="prob-page__card" :title="prob.title">
              <MarkdownBody
                class="prob-page__statement"
                :source="prob.statement"
                :image-base-path="imageBasePath"
              />
            </n-card>

            <n-card size="small" class="prob-page__card" title="讨论区">
              <CommentSection
                :post-type="0"
                :post-ident="prob.probNo"
                :image-base-path="imageBasePath"
              />
            </n-card>
          </div>

          <aside class="prob-page__side">
            <ProbSummaryCard :prob="prob" />

            <n-card size="small" class="prob-page__card prob-page__actions">
              <n-flex vertical :size="8">
                <n-button v-if="canManage" block secondary @click="goEdit">
                  <template #icon>
                    <n-icon :component="CreateOutline" />
                  </template>
                  编辑题目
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
                  删除题目
                </n-button>
                <n-button v-if="canManage" block secondary @click="goImages">
                  <template #icon>
                    <n-icon :component="ImageOutline" />
                  </template>
                  图片管理
                </n-button>
                <n-button
                  block
                  secondary
                  :disabled="prob.firstSolNo == null"
                  @click="goFirstSolution"
                >
                  <template #icon>
                    <n-icon :component="prob.firstSolNo == null ? BanOutline : BookOutline" />
                  </template>
                  {{ prob.firstSolNo == null ? '暂无题解' : '查看题解' }}
                </n-button>
                <n-button block secondary @click="goUploadSolution">
                  <template #icon>
                    <n-icon :component="CloudUploadOutline" />
                  </template>
                  上传题解
                </n-button>
                <n-button
                  v-if="authStore.isAdmin"
                  block
                  secondary
                  type="warning"
                  :loading="togglingOfficial"
                  @click="handleToggleOfficial"
                >
                  <template #icon>
                    <n-icon :component="prob.isOfficial ? RemoveCircleOutline : AddCircleOutline" />
                  </template>
                  {{ prob.isOfficial ? '从官方题目移除' : '添加到官方题目' }}
                </n-button>
              </n-flex>
            </n-card>

            <n-card
              v-if="prob.answerFields.length"
              size="small"
              class="prob-page__card"
              title="提交答案"
            >
              <n-form
                class="prob-page__answer-form"
                :show-feedback="false"
                @submit.prevent="handleSubmit"
              >
                <div
                  v-for="(field, index) in prob.answerFields"
                  :key="index"
                  class="prob-page__answer-block"
                >
                  <n-form-item>
                    <template #label>
                      <MarkdownBody class="prob-page__answer-label" :source="field.label + '：'" />
                    </template>
                    <n-input
                      v-model:value="answers[index]"
                      class="prob-page__answer-input"
                      type="textarea"
                      :autosize="{ minRows: 2, maxRows: 6 }"
                      placeholder="输入答案"
                      :status="answerErrors[index] ? 'error' : undefined"
                      @update:value="() => clearAnswerError(index)"
                    />
                  </n-form-item>
                  <n-text v-if="answerErrors[index]" type="error" class="prob-page__answer-error">
                    {{ answerErrors[index] }}
                  </n-text>
                </div>
                <div class="prob-page__submit">
                  <n-button
                    type="primary"
                    block
                    attr-type="submit"
                    :loading="submitting"
                    :disabled="!authStore.isLoggedIn"
                  >
                    {{ authStore.isLoggedIn ? '提交' : '登录后提交' }}
                  </n-button>
                </div>
              </n-form>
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
  NButton,
  NCard,
  NFlex,
  NForm,
  NFormItem,
  NIcon,
  NInput,
  NResult,
  NSpin,
  NText,
  useDialog,
  useMessage,
} from 'naive-ui'
import {
  AddCircleOutline,
  BanOutline,
  BookOutline,
  CloudUploadOutline,
  CreateOutline,
  ImageOutline,
  RemoveCircleOutline,
  TrashOutline,
} from '@vicons/ionicons5'

import MainLayout from '@/layouts/MainLayout.vue'
import CommentSection from '@/components/business/CommentSection.vue'
import MarkdownBody from '@/components/common/MarkdownBody.vue'
import ProbSummaryCard from '@/components/common/ProbSummaryCard.vue'
import UserIdentity from '@/components/common/UserIdentity.vue'
import {
  deleteProb,
  fetchProbDetail,
  setProbOfficial,
  submitProbAnswer,
} from '@/api/modules/probs'
import type { ProbDetail } from '@/api/types'
import { useAuthStore } from '@/stores/modules/auth'
import { usePageTitle } from '@/composables/usePageTitle'
import { cacheSubmissionResult } from '@/utils/submissionCache'

const route = useRoute()
const router = useRouter()
const dialog = useDialog()
const message = useMessage()
const authStore = useAuthStore()
const { setPageTitle, clearPageTitle } = usePageTitle()

const loading = ref(false)
const deleting = ref(false)
const togglingOfficial = ref(false)
const submitting = ref(false)
const error = ref('')
const prob = ref<ProbDetail | null>(null)
const answers = ref<string[]>([])
const answerErrors = ref<string[]>([])

const probNo = computed(() => String(route.params.probNo || ''))

const canManage = computed(() => {
  if (!prob.value || !authStore.isLoggedIn) return false
  if (authStore.isAdmin) return true
  return prob.value.source?.uid === authStore.userInfo?.uid
})

const imageBasePath = computed(() =>
  prob.value ? `/api/images/0/${encodeURIComponent(prob.value.probNo)}/` : '',
)

function noopLink() {
  // Outbound navigation is intentionally disabled for now.
}

function goCollections() {
  router.push({ name: 'Collection' })
}

function goEdit() {
  if (!prob.value) return
  router.push({ name: 'ProblemEdit', params: { probNo: prob.value.probNo } })
}

function goImages() {
  if (!prob.value) return
  router.push({ name: 'ProblemImages', params: { probNo: prob.value.probNo } })
}

function goFirstSolution() {
  if (!prob.value || prob.value.firstSolNo == null) return
  router.push({
    name: 'Solution',
    params: { probNo: prob.value.probNo, solNo: String(prob.value.firstSolNo) },
  })
}

function goUploadSolution() {
  if (!prob.value) return
  router.push({ name: 'SolutionUpload', params: { probNo: prob.value.probNo } })
}

function clearAnswerError(index: number) {
  if (!answerErrors.value[index]) return
  const next = [...answerErrors.value]
  next[index] = ''
  answerErrors.value = next
}

function validateAnswers(): boolean {
  if (!prob.value) return false
  const fields = prob.value.answerFields
  const errors = fields.map((_, index) => {
    const value = (answers.value[index] ?? '').trim()
    return value ? '' : '答案不能为空'
  })
  answerErrors.value = errors
  if (errors.some(Boolean)) {
    message.warning('请填写所有小题的答案')
    return false
  }
  return true
}

async function handleSubmit() {
  if (!prob.value) return
  if (!authStore.isLoggedIn) {
    message.warning('请先登录后再提交')
    router.push({ name: 'Login', query: { redirect: route.fullPath } })
    return
  }
  if (!validateAnswers()) return

  const fields = prob.value.answerFields
  const trimmed = fields.map((_, i) => (answers.value[i] ?? '').trim())
  const answerPayload = fields.length <= 1 ? trimmed[0] ?? '' : trimmed

  submitting.value = true
  try {
    const res = await submitProbAnswer(prob.value.probNo, answerPayload)
    cacheSubmissionResult(res.data)
    router.push({
      name: 'Submission',
      params: { submitId: String(res.data.submitId) },
    })
  } catch (err: unknown) {
    const e = err as { msg?: string; code?: string }
    message.error(`提交失败：${e.msg || '未知错误'}`)
  } finally {
    submitting.value = false
  }
}

function handleDelete() {
  if (!prob.value) return
  const currentProbNo = prob.value.probNo
  const confirmProbNo = ref('')
  const d = dialog.error({
    title: '确认删除题目吗？',
    content: () =>
      h('div', { style: 'display: flex; flex-direction: column; gap: 12px;' }, [
        h(
          'p',
          null,
          `删除后题目「${currentProbNo}」及其题解、评论、图片将无法恢复。请输入题目编号以确认。`,
        ),
        h(NInput, {
          placeholder: `请输入 ${currentProbNo}`,
          defaultValue: '',
          inputProps: {
            autocomplete: 'off',
            spellcheck: 'false',
            style: 'font-family: var(--font-mono);',
          },
          onUpdateValue: (value: string) => {
            confirmProbNo.value = value
          },
        }),
      ]),
    positiveText: '确认删除',
    negativeText: '取消',
    closable: false,
    maskClosable: false,
    onPositiveClick: async () => {
      if (confirmProbNo.value.trim() !== currentProbNo) {
        message.warning('题目编号不一致')
        return false
      }
      d.loading = true
      deleting.value = true
      try {
        await deleteProb(currentProbNo, confirmProbNo.value.trim())
        message.success('题目已删除')
        router.push({ name: 'Collection' })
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

async function handleToggleOfficial() {
  if (!prob.value || togglingOfficial.value) return
  const current = prob.value
  const nextOfficial = !current.isOfficial
  togglingOfficial.value = true
  try {
    const res = await setProbOfficial(current.probNo, nextOfficial)
    current.isOfficial = res.data.isOfficial
    message.success(res.data.isOfficial ? '已添加到官方题目' : '已从官方题目移除')
  } catch (error: unknown) {
    const err = error as { msg?: string }
    message.error(`操作失败：${err.msg || '未知错误'}`)
  } finally {
    togglingOfficial.value = false
  }
}

async function loadProb(no: string) {
  if (!no) {
    error.value = '题目编号无效'
    prob.value = null
    return
  }

  loading.value = true
  error.value = ''
  try {
    const res = await fetchProbDetail(no)
    prob.value = res.data
    answers.value = res.data.answerFields.map(() => '')
    answerErrors.value = res.data.answerFields.map(() => '')
    setPageTitle({
      mono: res.data.probNo,
      text: res.data.title || undefined,
    })
  } catch (err: unknown) {
    const e = err as { msg?: string; code?: string }
    error.value = e.msg || '加载题目失败'
    prob.value = null
    clearPageTitle()
  } finally {
    loading.value = false
  }
}

watch(
  probNo,
  (no) => {
    void loadProb(no)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  clearPageTitle()
})
</script>

<style scoped>
.prob-page {
  box-sizing: border-box;
  width: min(1200px, 100%);
  margin: 0 auto;
  padding: 20px 24px 40px;
}

.prob-page__error {
  margin-top: 48px;
}

.prob-page__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 16px;
  align-items: start;
}

.prob-page__main,
.prob-page__side {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.prob-page__card :deep(.n-card-header) {
  font-family: var(--font-sans);
}

.prob-page__statement {
  min-height: 80px;
}

.prob-page__answer-form {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.prob-page__answer-block + .prob-page__answer-block {
  margin-top: 16px;
}

.prob-page__answer-label {
  font-weight: normal;
}

.prob-page__answer-label :deep(p) {
  display: inline;
  margin: 0;
}

.prob-page__answer-input :deep(textarea) {
  font-family: var(--font-mono);
}

.prob-page__answer-error {
  display: block;
  margin-top: 4px;
  font-size: 12px;
}

.prob-page__answer-label :deep(.katex-display),
.prob-page__answer-label :deep(p.katex-block) {
  display: inline;
  margin: 0;
}

.prob-page__submit {
  margin-top: 16px;
}

@media (max-width: 900px) {
  .prob-page {
    padding: 16px 12px 32px;
  }

  .prob-page__grid {
    grid-template-columns: 1fr;
  }
}
</style>
