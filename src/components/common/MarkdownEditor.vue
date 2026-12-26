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
import { uploadPostImages } from '@/api/modules/images'
import { useTheme } from '@/composables/useTheme'

const props = withDefaults(
  defineProps<{
    imagePostType?: number
    imagePostIdent?: string
    /** Shown when uploading images without imagePostIdent. */
    imageIdentRequiredMessage?: string
    placeholder?: string
    disabled?: boolean
    height?: string
  }>(),
  {
    imagePostType: 0,
    imagePostIdent: '',
    imageIdentRequiredMessage: '请先填写题目编号，再上传图片',
    placeholder: '以 Markdown 格式输入内容',
    disabled: false,
    height: '420px',
  },
)

const content = defineModel<string>({ default: '' })
const { isDark } = useTheme()
const message = useMessage()

const imageBasePath = computed(() => {
  const ident = props.imagePostIdent.trim()
  if (!ident) return ''
  return `/api/images/${props.imagePostType}/${encodeURIComponent(ident)}/`
})

provide('markdownEditorSource', content)
provide('markdownEditorImageBasePath', imageBasePath)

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

async function handleUploadImg(files: File[], callback: UploadImgCallBack) {
  const ident = props.imagePostIdent.trim()
  if (!ident) {
    message.warning(props.imageIdentRequiredMessage)
    callback([])
    return
  }

  try {
    const res = await uploadPostImages(props.imagePostType, ident, files)
    callback(res.data.images.map((image) => image.name))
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
