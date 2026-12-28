<template>
  <MainLayout>
    <div class="prob-edit">
      <n-spin :show="loading">
        <n-result v-if="error" status="error" :title="error" class="prob-edit__error">
          <template #footer>
            <n-button v-if="isEdit" @click="goProblem">返回题目</n-button>
            <n-button v-else @click="goCollections">返回题集</n-button>
          </template>
        </n-result>

        <n-card v-else :title="pageHeading" size="small" class="prob-edit__card">
          <n-form
            ref="formRef"
            :model="form"
            :rules="rules"
            :label-placement="mobile ? 'top' : 'left'"
            :label-width="mobile ? 'auto' : 108"
            require-mark-placement="right-hanging"
          >
            <n-form-item label="题目编号" path="probNo">
              <n-input
                v-model:value="form.probNo"
                class="prob-edit__probno"
                :disabled="isEdit"
                :input-props="{ spellcheck: false, autocomplete: 'off' }"
                placeholder="题目编号"
              />
            </n-form-item>

            <n-form-item label="题目标题" path="title">
              <n-input
                v-model:value="form.title"
                :input-props="{ spellcheck: false, autocomplete: 'off' }"
                placeholder="题目标题"
              />
            </n-form-item>

            <n-form-item label="标签" path="tags">
              <ProbTagsInput v-model="form.tags" />
            </n-form-item>

            <n-form-item label="题目内容" path="statement" :show-feedback="false">
              <MarkdownEditor
                v-model="form.statement"
                :draft-session-id="draftSessionId"
                :ensure-draft-session="ensureDraft"
                :image-base-path="legacyImageBasePath"
                placeholder="以 Markdown 格式输入题面"
              />
            </n-form-item>

            <n-form-item label="答案" class="prob-edit__answer" :show-feedback="false">
              <AnswerEditor ref="answerEditorRef" v-model="form.answer" />
            </n-form-item>

            <n-form-item v-if="!isEdit && authStore.isAdmin" label="官方题目">
              <n-switch v-model:value="form.isOfficial">
                <template #checked>加入官方题目</template>
                <template #unchecked>不加入官方题目</template>
              </n-switch>
            </n-form-item>

            <div class="prob-edit__actions">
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
  NSwitch,
  useMessage,
} from 'naive-ui'
import type { FormInst, FormRules } from 'naive-ui'

import MainLayout from '@/layouts/MainLayout.vue'
import MarkdownEditor from '@/components/common/MarkdownEditor.vue'
import ProbTagsInput from '@/components/common/ProbTagsInput.vue'
import AnswerEditor from '@/components/forms/AnswerEditor.vue'
import { createProb, fetchProbDetail, updateProb } from '@/api/modules/probs'
import type { AnswerSchema } from '@/api/types'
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
const { draftSessionId, ensureDraft, abandon, clearLocal } = useImageDraft(() =>
  isEdit.value && form.probNo
    ? { purpose: 'problem', intendedOwnerType: 'problem', intendedOwnerId: form.probNo }
    : { purpose: 'problem' },
)

const formRef = ref<FormInst | null>(null)
const answerEditorRef = ref<InstanceType<typeof AnswerEditor> | null>(null)
const loading = ref(false)
const submitting = ref(false)
const error = ref('')

const form = reactive({
  probNo: '',
  title: '',
  tags: [] as string[],
  statement: '',
  answer: [] as AnswerSchema[],
  isOfficial: true,
})

const isEdit = computed(() => route.name === 'ProblemEdit')
const routeProbNo = computed(() => String(route.params.probNo || ''))

const pageHeading = computed(() => (isEdit.value ? '编辑题目' : '上传题目'))

/** Legacy relative-name preview while editing existing statements. */
const legacyImageBasePath = computed(() => {
  const no = (form.probNo || routeProbNo.value).trim()
  if (!isEdit.value || !no) return ''
  return `/api/images/0/${encodeURIComponent(no)}/`
})

const rules: FormRules = {
  probNo: [{ required: true, message: '请填写题目编号', trigger: ['blur', 'input'] }],
  title: [{ required: true, message: '请填写题目标题', trigger: ['blur', 'input'] }],
  statement: [{ required: true, message: '请填写题目内容', trigger: ['blur', 'input'] }],
}

function goCollections() {
  router.push({ name: 'Collection' })
}

function goProblem() {
  const no = form.probNo || routeProbNo.value
  if (!no) {
    goCollections()
    return
  }
  router.push({ name: 'Problem', params: { probNo: no } })
}

async function handleCancel() {
  await abandon()
  if (isEdit.value) goProblem()
  else goCollections()
}

async function loadForEdit(probNo: string) {
  if (!probNo) {
    error.value = '题目编号无效'
    return
  }

  loading.value = true
  error.value = ''
  try {
    const res = await fetchProbDetail(probNo)
    const canEdit =
      authStore.isAdmin || res.data.source?.uid === authStore.userInfo?.uid
    if (!canEdit) {
      error.value = '无权编辑该题目'
      return
    }
    form.probNo = res.data.probNo
    form.title = res.data.title || ''
    form.tags = res.data.tags.map((tag) => tag.title)
    form.statement = res.data.statement || ''
    form.answer = Array.isArray(res.data.answer) ? res.data.answer : []
    setPageTitle({ mono: res.data.probNo, text: '编辑题目' })
  } catch (err: unknown) {
    const e = err as { msg?: string }
    error.value = e.msg || '加载题目失败'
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

  if (!form.statement.trim()) {
    message.warning('请填写题目内容')
    return
  }

  const answerError = answerEditorRef.value?.validate()
  if (answerError) {
    message.warning(answerError)
    return
  }

  submitting.value = true
  try {
    if (isEdit.value) {
      await updateProb(form.probNo, {
        title: form.title.trim(),
        statement: form.statement,
        tags: form.tags,
        answer: form.answer,
        ...(draftSessionId.value ? { draftSessionId: draftSessionId.value } : {}),
      })
      clearLocal()
      message.success('题目已保存')
      router.push({ name: 'Problem', params: { probNo: form.probNo } })
      return
    }

    const res = await createProb({
      probNo: form.probNo.trim(),
      title: form.title.trim(),
      statement: form.statement,
      tags: form.tags,
      answer: form.answer,
      ...(draftSessionId.value ? { draftSessionId: draftSessionId.value } : {}),
      ...(authStore.isAdmin ? { isOfficial: form.isOfficial } : {}),
    })
    clearLocal()
    message.success('题目已上传')
    router.push({ name: 'Problem', params: { probNo: res.data.probNo } })
  } catch (err: unknown) {
    const e = err as { msg?: string }
    message.error(e.msg || (isEdit.value ? '保存失败' : '上传失败'))
  } finally {
    submitting.value = false
  }
}

watch(
  [isEdit, routeProbNo],
  ([edit, no]) => {
    error.value = ''
    if (edit) {
      void loadForEdit(no)
      return
    }
    form.probNo = ''
    form.title = ''
    form.tags = []
    form.statement = ''
    form.answer = []
    form.isOfficial = true
    setPageTitle('上传题目')
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  clearPageTitle()
})
</script>

<style scoped>
.prob-edit {
  box-sizing: border-box;
  width: min(1100px, 100%);
  margin: 0 auto;
  padding: 20px 24px 40px;
}

.prob-edit__error {
  margin-top: 48px;
}

.prob-edit__card :deep(.n-card-header),
.prob-edit__card :deep(.n-form-item-label) {
  font-family: var(--font-sans);
}

.prob-edit__probno :deep(.n-input__input-el) {
  font-family: var(--font-mono);
}

.prob-edit__answer {
  margin-top: 16px;
}

.prob-edit__actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 8px;
}

@media (max-width: 768px) {
  .prob-edit {
    padding: 16px 12px 32px;
  }
}
</style>
