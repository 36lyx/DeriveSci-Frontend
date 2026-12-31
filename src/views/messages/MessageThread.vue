<template>
  <MainLayout>
    <div class="thread">
      <n-flex class="thread__toolbar" align="center" justify="space-between" :wrap="true">
        <n-flex align="center" :size="8" :wrap="false">
          <n-button quaternary size="small" @click="goList">返回列表</n-button>
          <n-button v-if="peer" text @click="goPeerHome">
            {{ peer.userName }}
          </n-button>
        </n-flex>
        <n-button secondary size="small" :loading="loading" @click="load">
          <template #icon>
            <n-icon><RefreshOutline /></n-icon>
          </template>
          刷新消息
        </n-button>
      </n-flex>

      <n-spin :show="loading">
        <n-result v-if="error" status="error" :title="error" />
        <template v-else>
          <div ref="listEl" class="thread__list">
            <n-empty v-if="!loading && !messages.length" description="还没有消息，发一条吧" />
            <div
              v-for="msg in messages"
              :key="msg.msgId"
              class="thread__bubble"
              :class="{ 'thread__bubble--mine': msg.fromMe }"
            >
              <div class="thread__bubble-head">
                <UserLink v-if="msg.sender" :user="msg.sender" />
                <n-tooltip>
                  <template #trigger>
                    <n-text depth="3" class="thread__time">
                      {{ formatRelativeTime(msg.createdAt) }}
                    </n-text>
                  </template>
                  {{ formatAbsoluteTime(msg.createdAt) }}
                </n-tooltip>
                <n-button
                  v-if="msg.canDelete"
                  text
                  type="error"
                  size="tiny"
                  @click="handleDelete(msg)"
                >
                  删除
                </n-button>
              </div>
              <MarkdownBody class="thread__content" :source="msg.content" />
            </div>
          </div>

          <n-card size="small" class="thread__composer">
            <MarkdownEditor
              v-model="draft"
              height="220px"
              :draft-session-id="draftSessionId"
              :ensure-draft-session="ensureDraft"
              placeholder="以 Markdown 编写私信，可插入图片"
            />
            <div class="thread__actions">
              <n-button
                type="primary"
                :loading="sending"
                :disabled="!draft.trim()"
                @click="handleSend"
              >
                发送
              </n-button>
            </div>
          </n-card>
        </template>
      </n-spin>
    </div>
  </MainLayout>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  NButton,
  NCard,
  NEmpty,
  NFlex,
  NIcon,
  NResult,
  NSpin,
  NText,
  NTooltip,
  useDialog,
  useMessage,
} from 'naive-ui'
import { RefreshOutline } from '@vicons/ionicons5'

import MainLayout from '@/layouts/MainLayout.vue'
import MarkdownBody from '@/components/common/MarkdownBody.vue'
import MarkdownEditor from '@/components/common/MarkdownEditor.vue'
import UserLink from '@/components/common/UserLink.vue'
import {
  deleteMessage,
  fetchMessageThread,
  sendMessage,
} from '@/api/modules/messages'
import type { PrivateMessageItem, User } from '@/api/types'
import { useImageDraft } from '@/composables/useImageDraft'
import { usePageTitle } from '@/composables/usePageTitle'
import { useUnreadMessages } from '@/composables/useUnreadMessages'
import { formatAbsoluteTime, formatRelativeTime } from '@/utils/datetime'

const route = useRoute()
const router = useRouter()
const messageApi = useMessage()
const dialog = useDialog()
const { setPageTitle, clearPageTitle } = usePageTitle()
const { refreshUnread } = useUnreadMessages()

const loading = ref(false)
const sending = ref(false)
const error = ref('')
const peer = ref<User | null>(null)
const messages = ref<PrivateMessageItem[]>([])
const draft = ref('')
const listEl = ref<HTMLElement | null>(null)

const peerUid = computed(() => {
  const raw = Number(route.params.uid)
  return Number.isInteger(raw) && raw > 0 ? raw : NaN
})

const { draftSessionId, ensureDraft, clearLocal, abandon } = useImageDraft(() => ({
  purpose: 'message',
  intendedOwnerType: 'message',
}))

function goList() {
  router.push({ name: 'Chat' })
}

function goPeerHome() {
  if (!peer.value) return
  router.push({ name: 'UserHome', params: { uid: String(peer.value.uid) } })
}

async function scrollToBottom() {
  await nextTick()
  const el = listEl.value
  if (el) el.scrollTop = el.scrollHeight
}

async function load() {
  if (Number.isNaN(peerUid.value)) {
    error.value = '用户不存在'
    peer.value = null
    messages.value = []
    clearPageTitle()
    return
  }

  loading.value = true
  error.value = ''
  try {
    const res = await fetchMessageThread(peerUid.value)
    peer.value = res.data.peer
    messages.value = res.data.messages
    setPageTitle(`与 ${res.data.peer.userName} 的私信`)
    await refreshUnread()
    await scrollToBottom()
  } catch (err: unknown) {
    const e = err as { msg?: string }
    error.value = e.msg || '加载私信失败'
    peer.value = null
    messages.value = []
    clearPageTitle()
  } finally {
    loading.value = false
  }
}

async function handleSend() {
  const content = draft.value.trim()
  if (!content || Number.isNaN(peerUid.value)) return
  sending.value = true
  try {
    const payload: { content: string; draftSessionId?: string } = { content }
    if (draftSessionId.value) payload.draftSessionId = draftSessionId.value
    const res = await sendMessage(peerUid.value, payload)
    messages.value = [...messages.value, res.data.message]
    draft.value = ''
    clearLocal()
    messageApi.success('已发送')
    await scrollToBottom()
  } catch (err: unknown) {
    const e = err as { msg?: string }
    messageApi.error(e.msg || '发送失败')
  } finally {
    sending.value = false
  }
}

function handleDelete(msg: PrivateMessageItem) {
  dialog.warning({
    title: '删除这条私信？',
    content: '仅发送后 3 分钟内可删除，删除后不可恢复。',
    positiveText: '删除',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        await deleteMessage(msg.msgId)
        messages.value = messages.value.filter((m) => m.msgId !== msg.msgId)
        messageApi.success('已删除')
      } catch (err: unknown) {
        const e = err as { msg?: string }
        messageApi.error(e.msg || '删除失败')
        return false
      }
    },
  })
}

watch(
  () => route.params.uid,
  () => {
    void abandon()
    draft.value = ''
    void load()
  },
  { immediate: true },
)
</script>

<style scoped>
.thread {
  box-sizing: border-box;
  width: min(800px, 100%);
  margin: 0 auto;
  padding: 20px 24px 40px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: calc(100vh - 120px);
}

.thread__list {
  flex: 1;
  min-height: 240px;
  max-height: min(55vh, 560px);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 4px 2px 12px;
}

.thread__bubble {
  align-self: flex-start;
  max-width: min(100%, 640px);
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(128, 128, 128, 0.06);
  border: 1px solid rgba(128, 128, 128, 0.14);
}

.thread__bubble--mine {
  align-self: flex-end;
  background: rgba(128, 128, 128, 0.1);
  border-color: rgba(128, 128, 128, 0.18);
}

.thread__bubble-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 6px;
}

.thread__time {
  font-size: 12px;
  cursor: default;
}

.thread__content :deep(p) {
  margin: 0 0 0.4em;
}

.thread__content :deep(p:last-child) {
  margin-bottom: 0;
}

.thread__composer {
  position: sticky;
  bottom: 0;
}

.thread__actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
  font-family: var(--font-sans);
}

@media (max-width: 768px) {
  .thread {
    padding: 16px 12px 32px;
  }
}
</style>
