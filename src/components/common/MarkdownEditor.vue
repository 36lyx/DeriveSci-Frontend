<template>
  <div class="markdown-editor">
    <MdEditor
      v-model="content"
      language="zh-CN"
      :theme="isDark ? 'dark' : 'light'"
      preview-theme="default"
      :code-theme="isDark ? 'atom' : 'github'"
      :toolbars="toolbars"
      :style="{ height }"
      :placeholder="placeholder"
      :disabled="disabled"
      :preview-component="EditorMarkdownPreview"
      :on-upload-img="handleUploadImg"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, provide } from 'vue'
import { MdEditor } from 'md-editor-v3'
import type { ToolbarNames, UploadImgCallBack } from 'md-editor-v3'
import 'md-editor-v3/lib/style.css'
import { useMessage } from 'naive-ui'

import EditorMarkdownPreview from '@/components/common/EditorMarkdownPreview.vue'
import { uploadDraftImages } from '@/api/modules/images'
import { useTheme } from '@/composables/useTheme'

const props = withDefaults(
  defineProps<{
    /** Active draft session for uploads. Parent should create via useImageDraft. */
    draftSessionId?: string
    /** Called when upload needs a draft and none is set; should return a new session id. */
    ensureDraftSession?: () => Promise<string>
    placeholder?: string
    disabled?: boolean
    height?: string
    /**
     * Legacy relative-path base for previewing old content.
     * New uploads insert absolute `/api/images/<uuid>` URLs.
     */
    imageBasePath?: string
  }>(),
  {
    draftSessionId: '',
    ensureDraftSession: undefined,
    placeholder: '以 Markdown 格式输入内容',
    disabled: false,
    height: '420px',
    imageBasePath: '',
  },
)

const content = defineModel<string>({ default: '' })
const { isDark } = useTheme()
const message = useMessage()

const resolvedBasePath = computed(() => props.imageBasePath.trim())

provide('markdownEditorSource', content)
provide('markdownEditorImageBasePath', resolvedBasePath)

const toolbars: ToolbarNames[] = [
  'bold',
  'underline',
  'italic',
  '-',
  'title',
  'strikeThrough',
  'sub',
  'sup',
  'quote',
  'unorderedList',
  'orderedList',
  'task',
  '-',
  'codeRow',
  'code',
  'link',
  'image',
  'table',
  '-',
  'revoke',
  'next',
  '=',
  'pageFullscreen',
  'fullscreen',
  'preview',
  'previewOnly',
  'catalog',
]

async function resolveSessionId(): Promise<string> {
  const existing = props.draftSessionId.trim()
  if (existing) return existing
  if (props.ensureDraftSession) {
    return (await props.ensureDraftSession()).trim()
  }
  return ''
}

async function handleUploadImg(files: File[], callback: UploadImgCallBack) {
  let sessionId = ''
  try {
    sessionId = await resolveSessionId()
  } catch (error: unknown) {
    const err = error as { msg?: string }
    message.error(err.msg || '无法创建图片上传会话')
    callback([])
    return
  }

  if (!sessionId) {
    message.warning('图片上传会话未就绪，请稍后重试')
    callback([])
    return
  }

  try {
    const res = await uploadDraftImages(sessionId, files)
    // Absolute URLs — display no longer depends on ProbNo / postIdent.
    callback(res.data.images.map((image) => image.url))
  } catch (error: unknown) {
    const err = error as { msg?: string }
    message.error(err.msg || '图片上传失败')
    callback([])
  }
}

</script>

<style scoped>
.markdown-editor {
  width: 100%;
  min-width: 0;
}

/*
 * Naive UI 的表单项间距来自 feedback 行的 min-height（中号 24px），
 * 而不是控件之间的 margin。MarkdownEditor 所在项通常设了
 * show-feedback=false，反馈行被拿掉，下一项就会贴上来。
 * 在表单项上补回同样的 24px。
 */
:global(.n-form-item:has(.markdown-editor)) {
  margin-bottom: 24px;
}

.markdown-editor :deep(.md-editor) {
  border-radius: var(--n-border-radius);
}

.markdown-editor :deep(.md-editor-preview-wrapper),
.markdown-editor :deep(.md-editor-preview),
.markdown-editor :deep(.default-theme) {
  font-family: var(--font-main);
  color: inherit;
  background: transparent;
}
</style>
