<template>
  <MainLayout>
    <div class="sol-edit">
      <n-spin :show="loading">
        <n-result v-if="error" status="error" :title="error" class="sol-edit__error">
          <template #footer>
            <n-button v-if="isEdit" @click="goSolution">返回题解</n-button>
            <n-button v-else @click="goProblem">返回题目</n-button>
          </template>
        </n-result>

        <n-card v-else :title="pageHeading" size="small" class="sol-edit__card">
          <n-form
            ref="formRef"
            :model="form"
            :rules="rules"
            :label-placement="mobile ? 'top' : 'left'"
            :label-width="mobile ? 'auto' : 108"
            require-mark-placement="right-hanging"
          >
            <n-form-item label="题解标题" path="title">
              <n-input
                v-model:value="form.title"
                :input-props="{ spellcheck: false, autocomplete: 'off' }"
                placeholder="题解标题"
              />
            </n-form-item>

            <n-form-item label="题解内容" path="content" :show-feedback="false">
              <MarkdownEditor
                v-model="form.content"
                :draft-session-id="draftSessionId"
                :ensure-draft-session="ensureDraft"
                :image-base-path="legacyImageBasePath"
                placeholder="以 Markdown 格式输入题解"
              />
            </n-form-item>

            <div class="sol-edit__actions">
              <n-button @click="handleCancel">取消</n-button>
              <n-button type="primary" :loading="submitting" @click="handleSubmit">
                {{ isEdit ? '保存' : '上传' }}
              </n-button>
            </div>
          </n-form>
        </n-card>
      </n-spin>
    </div>
  </MainLayout>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  NButton,
  NCard,
  NForm,
  NFormItem,
  NInput,
  NResult,
  NSpin,
  useMessage,
} from 'naive-ui'
import type { FormInst, FormRules } from 'naive-ui'

import MainLayout from '@/layouts/MainLayout.vue'
import MarkdownEditor from '@/components/common/MarkdownEditor.vue'
import { createSol, fetchProbDetail, fetchSolDetail, updateSol } from '@/api/modules/probs'
import { useAuthStore } from '@/stores/modules/auth'
import { useImageDraft } from '@/composables/useImageDraft'
import { usePageTitle } from '@/composables/usePageTitle'
import { useResponsive } from '@/composables/useResponsive'

const route = useRoute()
const router = useRouter()
const message = useMessage()
const authStore = useAuthStore()
const { setPageTitle, clearPageTitle } = usePageTitle()
const { mobile } = useResponsive()

const formRef = ref<FormInst | null>(null)
const loading = ref(false)
const submitting = ref(false)
const error = ref('')

const form = reactive({
  title: '',
  content: '',
})

const isEdit = computed(() => route.name === 'SolutionEdit')
const routeProbNo = computed(() => String(route.params.probNo || ''))
const routeSolNo = computed(() => String(route.params.solNo || ''))

const pageHeading = computed(() => (isEdit.value ? '编辑题解' : '上传题解'))

const solutionOwnerId = computed(() => {
  const probNo = routeProbNo.value.trim()
  const solNo = routeSolNo.value.trim()
  if (!probNo || solNo === '') return ''
  return `${probNo},${solNo}`
})

const legacyImageBasePath = computed(() => {
  if (!isEdit.value || !solutionOwnerId.value) return ''
  return `/api/images/1/${encodeURIComponent(solutionOwnerId.value)}/`
})

const { draftSessionId, ensureDraft, abandon, clearLocal } = useImageDraft(() =>
  isEdit.value && solutionOwnerId.value
    ? {
        purpose: 'solution',
        intendedOwnerType: 'solution',
        intendedOwnerId: solutionOwnerId.value,
      }
    : { purpose: 'solution' },
)

const rules: FormRules = {
  title: [{ required: true, message: '请填写题解标题', trigger: ['blur', 'input'] }],
  content: [{ required: true, message: '请填写题解内容', trigger: ['blur', 'input'] }],
}

function goProblem() {
  const no = routeProbNo.value
  if (!no) {
    router.push({ name: 'Collection' })
    return
  }
  router.push({ name: 'Problem', params: { probNo: no } })
}

function goSolution() {
  const probNo = routeProbNo.value
  const solNo = routeSolNo.value
  if (!probNo || solNo === '') {
    goProblem()
    return
  }
  router.push({ name: 'Solution', params: { probNo, solNo } })
}

async function handleCancel() {
  await abandon()
  if (isEdit.value) goSolution()
  else goProblem()
}

async function loadForUpload(probNo: string) {
  if (!probNo) {
    error.value = '题目编号无效'
    return
  }

  loading.value = true
  error.value = ''
  try {
    const res = await fetchProbDetail(probNo)
    form.title = ''
    form.content = ''
    setPageTitle({ mono: res.data.probNo, text: '上传题解' })
  } catch (err: unknown) {
    const e = err as { msg?: string }
    error.value = e.msg || '加载题目失败'
    clearPageTitle()
  } finally {
    loading.value = false
  }
}

async function loadForEdit(probNo: string, solNo: string) {
  if (!probNo || solNo === '' || Number.isNaN(Number(solNo))) {
    error.value = '题解编号无效'
    return
  }

  loading.value = true
  error.value = ''
  try {
    const res = await fetchSolDetail(probNo, solNo)
    const canEdit =
      authStore.isAdmin || res.data.source?.uid === authStore.userInfo?.uid
    if (!canEdit) {
      error.value = '无权编辑该题解'
      return
    }
    form.title = res.data.title || ''
    form.content = res.data.content || ''
    setPageTitle({ mono: res.data.probNo, text: '编辑题解' })
  } catch (err: unknown) {
    const e = err as { msg?: string }
    error.value = e.msg || '加载题解失败'
    clearPageTitle()
  } finally {
    loading.value = false
  }
}

async function handleSubmit() {
  try {
    await formRef.value?.validate()
  } catch {
    return
  }

  if (!form.content.trim()) {
    message.warning('请填写题解内容')
    return
  }

  submitting.value = true
  try {
    if (isEdit.value) {
      const res = await updateSol(routeProbNo.value, routeSolNo.value, {
        title: form.title.trim(),
        content: form.content,
        ...(draftSessionId.value ? { draftSessionId: draftSessionId.value } : {}),
      })
      clearLocal()
      message.success('题解已保存')
      router.push({
        name: 'Solution',
        params: { probNo: res.data.probNo, solNo: String(res.data.solNo) },
      })
      return
    }

    const res = await createSol(routeProbNo.value, {
      title: form.title.trim(),
      content: form.content,
      ...(draftSessionId.value ? { draftSessionId: draftSessionId.value } : {}),
    })
    clearLocal()
    message.success('题解已上传')
    router.push({
      name: 'Solution',
      params: { probNo: res.data.probNo, solNo: String(res.data.solNo) },
    })
  } catch (err: unknown) {
    const e = err as { msg?: string }
    message.error(e.msg || (isEdit.value ? '保存失败' : '上传失败'))
  } finally {
    submitting.value = false
  }
}

watch(
  [isEdit, routeProbNo, routeSolNo],
  ([edit, probNo, solNo]) => {
    error.value = ''
    if (edit) {
      void loadForEdit(probNo, solNo)
      return
    }
    form.title = ''
    form.content = ''
    void loadForUpload(probNo)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  clearPageTitle()
})
</script>

<style scoped>
.sol-edit {
  box-sizing: border-box;
  width: min(1100px, 100%);
  margin: 0 auto;
  padding: 20px 24px 40px;
}

.sol-edit__error {
  margin-top: 48px;
}

.sol-edit__card :deep(.n-card-header),
.sol-edit__card :deep(.n-form-item-label) {
  font-family: var(--font-sans);
}

.sol-edit__actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 8px;
}

@media (max-width: 768px) {
  .sol-edit {
    padding: 16px 12px 32px;
  }
}
</style>
