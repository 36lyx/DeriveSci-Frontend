<template>
  <div class="comment-item" :data-commentid="comment.cmtId">
    <n-flex align="flex-start" :size="12" :wrap="false">
      <n-avatar
        round
        :size="36"
        object-fit="cover"
        :src="comment.user?.avatar || undefined"
      />
      <div class="comment-item__body">
        <div class="comment-item__title">
          <a
            class="comment-item__user"
            :class="{ 'comment-item__user--plain': !comment.user }"
            href="#"
            @click.prevent="goUser(comment.user)"
          >
            {{ comment.user?.userName || '已注销用户' }}
          </a>
          <template v-if="showReplyTarget">
            <span class="comment-item__arrow">▶</span>
            <a
              class="comment-item__user"
              :class="{ 'comment-item__user--plain': !comment.replyToUser }"
              href="#"
              @click.prevent="goUser(comment.replyToUser)"
            >
              {{ comment.replyToUser?.userName || '已注销用户' }}
            </a>
          </template>
        </div>

        <MarkdownBody
          class="comment-item__content"
          :source="comment.content"
          :image-base-path="imageBasePath"
        />

        <n-flex class="comment-item__foot" align="center" :size="12">
          <n-tooltip>
            <template #trigger>
              <n-text depth="3">{{ formatRelativeTime(comment.createdAt) }}</n-text>
            </template>
            {{ formatAbsoluteTime(comment.createdAt) }}
          </n-tooltip>

          <n-button text type="primary" @click="$emit('reply', comment.cmtId)">
            <template #icon>
              <n-icon :component="ChatbubbleEllipsesOutline" />
            </template>
            回复
          </n-button>

          <n-button
            v-if="comment.canDelete"
            text
            type="error"
            @click="$emit('delete', comment.cmtId)"
          >
            <template #icon>
              <n-icon :component="TrashOutline" />
            </template>
            删除
          </n-button>
        </n-flex>

        <div v-if="replyingTo === comment.cmtId" class="comment-item__reply-form">
          <MarkdownEditor
            :model-value="replyDraft"
            height="180px"
            :draft-session-id="replyDraftSessionId"
            :ensure-draft-session="ensureReplyDraft"
            :disabled="replyPosting"
            placeholder="以 Markdown 回复，可插入图片"
            @update:model-value="$emit('update:replyDraft', $event)"
          />
          <n-flex justify="end" :size="8" class="comment-item__reply-actions">
            <n-button quaternary :disabled="replyPosting" @click="$emit('cancel-reply')">
              取消
            </n-button>
            <n-button
              type="primary"
              :loading="replyPosting"
              :disabled="!replyDraft.trim()"
              @click="$emit('submit-reply', comment.cmtId)"
            >
              发表
            </n-button>
          </n-flex>
        </div>
      </div>
    </n-flex>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { NAvatar, NButton, NFlex, NIcon, NText, NTooltip } from 'naive-ui'
import { ChatbubbleEllipsesOutline, TrashOutline } from '@vicons/ionicons5'

import MarkdownBody from '@/components/common/MarkdownBody.vue'
import MarkdownEditor from '@/components/common/MarkdownEditor.vue'
import type { CommentItem, User } from '@/api/types'
import { formatAbsoluteTime, formatRelativeTime } from '@/utils/datetime'

const props = withDefaults(
  defineProps<{
    comment: CommentItem
    parentId?: number | null
    imageBasePath?: string
    toplevel?: boolean
    replyingTo?: number | null
    replyDraft?: string
    replyPosting?: boolean
    replyDraftSessionId?: string
    ensureReplyDraft?: () => Promise<string>
  }>(),
  {
    parentId: null,
    imageBasePath: '',
    toplevel: false,
    replyingTo: null,
    replyDraft: '',
    replyPosting: false,
    replyDraftSessionId: '',
    ensureReplyDraft: undefined,
  },
)

defineEmits<{
  reply: [cmtId: number]
  delete: [cmtId: number]
  'update:replyDraft': [value: string]
  'submit-reply': [cmtId: number]
  'cancel-reply': []
}>()

const router = useRouter()

const showReplyTarget = computed(() => {
  if (props.toplevel) return false
  // Direct replies to the toplevel comment hide the "▶ user" marker.
  if (props.parentId != null && props.comment.replyToId === props.parentId) return false
  return !!props.comment.replyToUser || !!props.comment.replyToId
})

function goUser(user: User | null) {
  if (!user) return
  router.push({ name: 'UserHome', params: { uid: String(user.uid) } })
}
</script>

<style scoped>
.comment-item__body {
  flex: 1 1 auto;
  min-width: 0;
}

.comment-item__title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
  font-family: var(--font-sans);
  font-weight: 600;
}

.comment-item__user {
  color: inherit;
  cursor: pointer;
}

.comment-item__user:hover {
  text-decoration: underline;
}

.comment-item__user--plain,
.comment-item__user--plain:hover {
  cursor: default;
  text-decoration: none;
}

.comment-item__arrow {
  color: var(--n-text-color-3, rgba(128, 128, 128, 0.8));
  font-size: 12px;
}

.comment-item__content {
  margin-bottom: 8px;
}

.comment-item__content :deep(p) {
  margin: 0 0 0.5em;
}

.comment-item__content :deep(p:last-child) {
  margin-bottom: 0;
}

.comment-item__foot {
  font-size: 13px;
}

.comment-item__reply-form {
  margin-top: 10px;
}

.comment-item__reply-actions {
  margin-top: 8px;
}
</style>
