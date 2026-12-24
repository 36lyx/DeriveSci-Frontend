<template>
  <MainLayout>
    <div class="prob-page">
      <n-spin :show="loading">
        <n-result
          v-if="error"
          status="error"
          :title="error"
          class="prob-page__error"
        >
          <template #footer>
            <n-button @click="goCollections">返回题集</n-button>
          </template>
        </n-result>

        <div v-else-if="prob" class="prob-page__grid">
          <div class="prob-page__main">
            <n-card size="small" class="prob-page__card">
              <n-flex align="center" :size="12" class="prob-page__author">
                <n-avatar
                  round
                  :size="40"
                  object-fit="cover"
                  :src="prob.source?.avatar || undefined"
                />
                <div>
                  <n-text depth="3" class="prob-page__label">作者</n-text>
                  <div>
                    <a class="prob-page__link" href="#" @click.prevent="noopLink">
                      {{ prob.source?.userName || '未知用户' }}
                    </a>
                  </div>
                </div>
              </n-flex>
            </n-card>

            <n-card size="small" class="prob-page__card" title="题目内容">
              <MarkdownBody
                class="prob-page__statement"
                :source="prob.statement"
                :image-base-path="imageBasePath"
              />
            </n-card>

            <n-card size="small" class="prob-page__card" title="讨论区">
              <n-empty description="讨论区即将开放" />
            </n-card>
          </div>

          <aside class="prob-page__side">
            <n-card size="small" class="prob-page__card" title="题目概要">
              <n-descriptions :column="1" label-placement="left" size="small">
                <n-descriptions-item label="创建时间">
                  {{ formatTime(prob.createdAt) }}
                </n-descriptions-item>
                <n-descriptions-item label="最后修改">
                  {{ formatTime(prob.updatedAt) }}
                </n-descriptions-item>
                <n-descriptions-item v-if="prob.tags.length" label="题目标签">
                  <ProbTagsDisplay :tags="prob.tags" />
                </n-descriptions-item>
                <n-descriptions-item v-if="prob.isOfficial" label="类型">
                  <n-tag size="small" type="info" :bordered="false">官方题目</n-tag>
                </n-descriptions-item>
              </n-descriptions>
            </n-card>

            <n-card size="small" class="prob-page__card" title="功能">
              <n-flex vertical :size="8">
                <n-button
                  v-if="canManage"
                  block
                  secondary
                  @click="noopLink"
                >
                  编辑题目
                </n-button>
                <n-button
                  v-if="canManage"
                  block
                  secondary
                  type="error"
                  @click="noopLink"
                >
                  删除题目
                </n-button>
                <n-button
                  v-if="canManage"
                  block
                  secondary
                  @click="noopLink"
                >
                  图片管理
                </n-button>
                <n-button block secondary @click="noopLink">查看题解</n-button>
                <n-button block secondary @click="noopLink">上传题解</n-button>
                <n-button
                  v-if="authStore.isAdmin"
                  block
                  secondary
                  type="warning"
                  @click="noopLink"
                >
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
              <n-form :show-feedback="false" @submit.prevent="handleSubmit">
                <n-form-item
                  v-for="(field, index) in prob.answerFields"
                  :key="index"
                  :label="field.tag"
                >
                  <n-input
                    v-model:value="answers[index]"
                    type="textarea"
                    :autosize="{ minRows: 2, maxRows: 6 }"
                    placeholder="输入答案"
                  />
                </n-form-item>
                <div class="prob-page__submit">
                  <n-button type="primary" block attr-type="submit">提交</n-button>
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
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  NAvatar,
  NButton,
  NCard,
  NDescriptions,
  NDescriptionsItem,
  NEmpty,
  NFlex,
  NForm,
  NFormItem,
  NInput,
  NResult,
  NSpin,
  NTag,
  NText,
  useMessage,
} from 'naive-ui'

import MainLayout from '@/layouts/MainLayout.vue'
import MarkdownBody from '@/components/common/MarkdownBody.vue'
import ProbTagsDisplay from '@/components/common/ProbTagsDisplay.vue'
import { fetchProbDetail } from '@/api/modules/probs'
import type { ProbDetail } from '@/api/types'
import { useAuthStore } from '@/stores/modules/auth'
import { usePageTitle } from '@/composables/usePageTitle'

const route = useRoute()
const router = useRouter()
const message = useMessage()
const authStore = useAuthStore()
const { setPageTitle, clearPageTitle } = usePageTitle()

const loading = ref(false)
const error = ref('')
const prob = ref<ProbDetail | null>(null)
const answers = ref<string[]>([])

const probNo = computed(() => String(route.params.probNo || ''))

const canManage = computed(() => {
  if (!prob.value || !authStore.isLoggedIn) return false
  if (authStore.isAdmin) return true
  return prob.value.source?.uid === authStore.userInfo?.uid
})

const imageBasePath = computed(() =>
  prob.value ? `/images/0/${encodeURIComponent(prob.value.probNo)}/` : '',
)

function formatTime(iso: string) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('zh-CN', { hour12: false })
}

function noopLink() {
  // Outbound navigation is intentionally disabled for now.
}

function goCollections() {
  router.push({ name: 'Collection' })
}

function handleSubmit() {
  message.info('提交答案功能即将开放')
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

.prob-page__label {
  display: block;
  font-size: 12px;
  font-family: var(--font-sans);
}

.prob-page__link {
  color: var(--n-text-color);
  font-weight: 600;
  cursor: pointer;
}

.prob-page__link:hover {
  text-decoration: underline;
}

.prob-page__card :deep(.n-card-header) {
  font-family: var(--font-sans);
}

.prob-page__statement {
  min-height: 80px;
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
