<template>
  <MainLayout>
    <div class="messages">
      <n-flex class="messages__toolbar" align="center" justify="space-between">
        <n-text depth="3">手动刷新会话列表，不会自动轮询。</n-text>
        <n-button secondary :loading="loading" @click="load">
          <template #icon>
            <n-icon><RefreshOutline /></n-icon>
          </template>
          刷新
        </n-button>
      </n-flex>

      <n-spin :show="loading">
        <n-result v-if="error" status="error" :title="error" />
        <n-empty v-else-if="!loading && !conversations.length" description="暂无私信会话" />
        <div v-else class="messages__list">
          <button
            v-for="item in conversations"
            :key="item.peer.uid"
            type="button"
            class="messages__row"
            :class="{ 'messages__row--unread': item.unreadCount > 0 }"
            @click="openThread(item.peer.uid)"
          >
            <n-avatar
              round
              :size="44"
              object-fit="cover"
              :src="item.peer.avatar || undefined"
            />
            <div class="messages__meta">
              <div class="messages__meta-top">
                <span class="messages__name">
                  <span
                    v-if="item.unreadCount > 0"
                    class="messages__dot"
                    aria-hidden="true"
                  />
                  {{ item.peer.userName }}
                </span>
                <n-tooltip>
                  <template #trigger>
                    <n-text depth="3" class="messages__time">
                      {{ formatRelativeTime(item.lastMessage.createdAt) }}
                    </n-text>
                  </template>
                  {{ formatAbsoluteTime(item.lastMessage.createdAt) }}
                </n-tooltip>
              </div>
              <div class="messages__preview">
                <span v-if="item.lastMessage.fromMe" class="messages__from-me">我：</span>
                {{ item.lastMessage.content || '（无文字）' }}
              </div>
            </div>
          </button>
        </div>
      </n-spin>
    </div>
  </MainLayout>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  NAvatar,
  NButton,
  NEmpty,
  NFlex,
  NIcon,
  NResult,
  NSpin,
  NText,
  NTooltip,
  useMessage,
} from 'naive-ui'
import { RefreshOutline } from '@vicons/ionicons5'

import MainLayout from '@/layouts/MainLayout.vue'
import { fetchConversations } from '@/api/modules/messages'
import type { ConversationItem } from '@/api/types'
import { formatAbsoluteTime, formatRelativeTime } from '@/utils/datetime'
import { usePageTitle } from '@/composables/usePageTitle'
import { useUnreadMessages } from '@/composables/useUnreadMessages'

const router = useRouter()
const message = useMessage()
const { setPageTitle } = usePageTitle()
const { refreshUnread } = useUnreadMessages()

const loading = ref(false)
const error = ref('')
const conversations = ref<ConversationItem[]>([])

setPageTitle('私信')

function openThread(uid: number) {
  router.push({ name: 'ChatThread', params: { uid: String(uid) } })
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await fetchConversations()
    conversations.value = res.data.conversations
    await refreshUnread()
  } catch (err: unknown) {
    const e = err as { msg?: string }
    error.value = e.msg || '加载会话失败'
    conversations.value = []
    message.error(error.value)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void load()
})
</script>

<style scoped>
.messages {
  box-sizing: border-box;
  width: min(720px, 100%);
  margin: 0 auto;
  padding: 20px 24px 40px;
}

.messages__toolbar {
  margin-bottom: 16px;
}

.messages__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.messages__row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
  padding: 12px;
  /* Do not use Naive --n-color here: n-spin sets it to primaryColor. */
  border: 1px solid rgba(128, 128, 128, 0.22);
  border-radius: 10px;
  background: transparent;
  text-align: left;
  cursor: pointer;
  font: inherit;
  color: inherit;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.messages__row:hover {
  background: rgba(128, 128, 128, 0.06);
}

.messages__row--unread {
  background: rgba(128, 128, 128, 0.04);
  border-color: rgba(128, 128, 128, 0.32);
}

.messages__meta {
  flex: 1;
  min-width: 0;
}

.messages__meta-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.messages__name {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--font-sans);
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.messages__dot {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #f56c6c;
}

.messages__preview {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  color: var(--n-text-color-2, #606266);
}

.messages__from-me {
  color: var(--n-text-color-3, #909399);
}

.messages__time {
  flex-shrink: 0;
  font-size: 12px;
  cursor: default;
}

@media (max-width: 768px) {
  .messages {
    padding: 16px 12px 32px;
  }
}
</style>
