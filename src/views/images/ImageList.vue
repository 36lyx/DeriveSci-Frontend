<template>
  <MainLayout>
    <div class="images-page">
      <n-card class="images-page__card" size="small" :content-style="{ padding: 0 }">
        <template #header>
          <n-flex align="center" justify="space-between">
            <span class="images-page__title">图片列表</span>
            <n-button size="small" secondary @click="goBack">返回内容</n-button>
          </n-flex>
        </template>

        <n-spin :show="loading">
          <n-result v-if="error" status="error" :title="error" class="images-page__error">
            <template #footer>
              <n-button @click="goBack">返回</n-button>
            </template>
          </n-result>

          <template v-else>
            <n-data-table
              v-if="loading || images.length > 0"
              :columns="columns"
              :data="images"
              :bordered="false"
              :single-line="false"
              size="small"
              :scroll-x="720"
              :row-key="(row: ImageAssetItem) => row.id"
            />
            <n-empty v-else class="images-page__empty" description="暂无图片" />
          </template>
        </n-spin>
      </n-card>

      <n-modal
        v-model:show="previewVisible"
        preset="card"
        :title="previewImage?.originalName || previewImage?.name || '预览'"
        style="width: min(720px, 92vw)"
      >
        <div v-if="previewImage" class="images-page__preview">
          <img
            class="images-page__preview-img"
            :class="{ 'images-page__preview-img--invert': isDark }"
            :src="previewSrc"
            :alt="previewImage.originalName || previewImage.name"
          />
        </div>
      </n-modal>

      <input
        ref="fileInput"
        class="images-page__file"
        type="file"
        accept="image/*"
        @change="onReuploadFile"
      />
    </div>
  </MainLayout>
</template>

<script setup lang="ts">
import { computed, h, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  NAvatar,
  NButton,
  NCard,
  NDataTable,
  NEmpty,
  NFlex,
  NIcon,
  NModal,
  NResult,
  NSpin,
  NText,
  useDialog,
  useMessage,
} from 'naive-ui'
import type { DataTableColumns } from 'naive-ui'
import { CloudUploadOutline, EyeOutline, TrashOutline } from '@vicons/ionicons5'

import MainLayout from '@/layouts/MainLayout.vue'
import {
  deleteImageAsset,
  fetchOwnerImages,
  reuploadImageAsset,
  type ImageAssetItem,
  type ImageOwnerType,
} from '@/api/modules/images'
import { useTheme } from '@/composables/useTheme'
import { formatFileSize } from '@/utils/filesize'

const route = useRoute()
const router = useRouter()
const dialog = useDialog()
const message = useMessage()
const { isDark } = useTheme()

const loading = ref(false)
const error = ref('')
const images = ref<ImageAssetItem[]>([])
const previewVisible = ref(false)
const previewImage = ref<ImageAssetItem | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const reuploadTarget = ref<ImageAssetItem | null>(null)
const bustTokens = ref<Record<string, number>>({})

const postType = computed(() => {
  const fromMeta = route.meta.postType
  if (typeof fromMeta === 'number') return fromMeta
  return Number(route.params.postType || 0)
})

const ownerType = computed<ImageOwnerType | null>(() => {
  if (postType.value === 0) return 'problem'
  if (postType.value === 1) return 'solution'
  if (postType.value === 3) return 'article'
  return null
})

const ownerId = computed(() => {
  if (postType.value === 1) {
    return `${route.params.probNo},${route.params.solNo}`
  }
  if (route.params.postIdent != null) return String(route.params.postIdent)
  return String(route.params.probNo || '')
})

const previewSrc = computed(() => {
  if (!previewImage.value) return ''
  const bust = bustTokens.value[previewImage.value.id]
  return bust ? `${previewImage.value.url}?t=${bust}` : previewImage.value.url
})

const columns = computed<DataTableColumns<ImageAssetItem>>(() => [
  {
    title: '文件名',
    key: 'originalName',
    minWidth: 180,
    render(row) {
      return h('span', { class: 'images-page__filename' }, row.originalName || row.name)
    },
  },
  {
    title: '大小',
    key: 'size',
    width: 110,
    render(row) {
      return formatFileSize(row.size)
    },
  },
  {
    title: '上传者',
    key: 'uploader',
    width: 160,
    render(row) {
      if (!row.uploader) return h(NText, { depth: 3 }, { default: () => '系统' })
      return h(
        NFlex,
        { align: 'center', size: 8, wrap: false },
        {
          default: () => [
            h(NAvatar, {
              round: true,
              size: 24,
              objectFit: 'cover',
              src: row.uploader?.avatar || undefined,
            }),
            h('span', null, row.uploader?.userName),
          ],
        },
      )
    },
  },
  {
    title: '操作',
    key: 'actions',
    width: 220,
    render(row) {
      return h(
        NFlex,
        { size: 4, wrap: false },
        {
          default: () => [
            h(
              NButton,
              {
                size: 'tiny',
                secondary: true,
                onClick: (e: MouseEvent) => {
                  e.stopPropagation()
                  openPreview(row)
                },
              },
              {
                icon: () => h(NIcon, { component: EyeOutline }),
                default: () => '预览',
              },
            ),
            h(
              NButton,
              {
                size: 'tiny',
                secondary: true,
                onClick: (e: MouseEvent) => {
                  e.stopPropagation()
                  startReupload(row)
                },
              },
              {
                icon: () => h(NIcon, { component: CloudUploadOutline }),
                default: () => '重传',
              },
            ),
            h(
              NButton,
              {
                size: 'tiny',
                secondary: true,
                type: 'error',
                onClick: (e: MouseEvent) => {
                  e.stopPropagation()
                  confirmDelete(row)
                },
              },
              {
                icon: () => h(NIcon, { component: TrashOutline }),
                default: () => '删除',
              },
            ),
          ],
        },
      )
    },
  },
])

function goBack() {
  if (postType.value === 1) {
    router.push({
      name: 'Solution',
      params: {
        probNo: String(route.params.probNo || ''),
        solNo: String(route.params.solNo || ''),
      },
    })
    return
  }
  if (route.params.probNo) {
    router.push({
      name: 'Problem',
      params: { probNo: String(route.params.probNo) },
    })
    return
  }
  router.back()
}

async function loadImages() {
  if (!ownerId.value || !ownerType.value) {
    error.value = '帖子标识无效'
    images.value = []
    return
  }

  loading.value = true
  error.value = ''
  try {
    const res = await fetchOwnerImages(ownerType.value, ownerId.value)
    images.value = res.data.images
  } catch (err: unknown) {
    const e = err as { msg?: string }
    error.value = e.msg || '加载图片列表失败'
    images.value = []
  } finally {
    loading.value = false
  }
}

function openPreview(row: ImageAssetItem) {
  previewImage.value = row
  previewVisible.value = true
}

function startReupload(row: ImageAssetItem) {
  reuploadTarget.value = row
  if (fileInput.value) {
    fileInput.value.value = ''
    fileInput.value.click()
  }
}

async function onReuploadFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  const target = reuploadTarget.value
  reuploadTarget.value = null
  if (!file || !target) return

  try {
    const res = await reuploadImageAsset(target.id, file)
    const index = images.value.findIndex((item) => item.id === target.id)
    if (index >= 0) images.value[index] = res.data.image
    bustTokens.value = {
      ...bustTokens.value,
      [target.id]: Date.now(),
    }
    message.success('重新上传成功')
  } catch (err: unknown) {
    const e = err as { msg?: string }
    message.error(`重新上传失败：${e.msg || '未知错误'}`)
  }
}

function confirmDelete(row: ImageAssetItem) {
  dialog.warning({
    title: '删除图片',
    content: `确定删除「${row.originalName || row.name}」吗？正文中对该图片的引用将失效。`,
    positiveText: '删除',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        await deleteImageAsset(row.id)
        images.value = images.value.filter((item) => item.id !== row.id)
        if (previewImage.value?.id === row.id) {
          previewVisible.value = false
          previewImage.value = null
        }
        message.success('已删除')
      } catch (err: unknown) {
        const e = err as { msg?: string }
        message.error(`删除失败：${e.msg || '未知错误'}`)
        return false
      }
    },
  })
}

watch(
  () => [postType.value, ownerId.value] as const,
  () => {
    void loadImages()
  },
)

onMounted(() => {
  void loadImages()
})
</script>

<style scoped>
.images-page {
  box-sizing: border-box;
  width: min(1100px, 100%);
  margin: 0 auto;
  padding: 20px 24px 40px;
}

.images-page__title {
  font-family: var(--font-sans);
  font-weight: 600;
}

.images-page__error,
.images-page__empty {
  padding: 24px 0;
}

.images-page__card {
  overflow-x: auto;
}

.images-page__file {
  display: none;
}

.images-page__preview {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 120px;
}

.images-page__preview-img {
  max-width: 100%;
  max-height: 70vh;
  object-fit: contain;
}

.images-page__preview-img--invert {
  filter: invert(1);
}

.images-page :deep(.images-page__filename) {
  font-family: var(--font-mono);
}

@media (max-width: 768px) {
  .images-page {
    padding: 16px 12px 32px;
  }
}
</style>
