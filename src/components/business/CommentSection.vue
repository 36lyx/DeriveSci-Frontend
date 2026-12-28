<template>
  <div class="comment-section">
    <n-card size="small" class="comment-section__composer">
      <n-form v-if="authStore.isLoggedIn" :show-feedback="false" @submit.prevent="submitTop">
        <MarkdownEditor
          v-model="topContent"
          height="220px"
          :draft-session-id="topDraftSessionId"
          :ensure-draft-session="ensureTopDraft"
          placeholder="以 Markdown 发表见解，可插入图片"
        />
        <div class="comment-section__actions">
          <n-button type="primary" attr-type="submit" :loading="posting" :disabled="!topContent.trim()">
            发表
          </n-button>
        </div>
      </n-form>
      <n-empty v-else description="登录后即可参与讨论" size="small" />
    </n-card>

    <n-spin :show="loading">
      <div class="comment-section__list">
        <template v-if="comments.length">
          <div
            v-for="comment in comments"
            :key="comment.cmtId"
            class="comment"
            :id="`comment-${comment.cmtId}`"
          >
            <CommentItemView
              :comment="comment"
              :image-base-path="imageBasePath"
              :replying-to="replyingToId"
              :reply-draft="replyDraft"
              :reply-posting="replyPosting"
              :reply-draft-session-id="replyDraftSessionId"
              :ensure-reply-draft="ensureReplyDraft"
              toplevel
              @reply="openReply"
              @delete="handleDelete"
              @update:reply-draft="replyDraft = $event"
              @submit-reply="submitReply"
              @cancel-reply="closeReply"
            />

            <div v-if="comment.replies?.length" class="comment__replies">
              <CommentItemView
                v-for="reply in comment.replies"
                :key="reply.cmtId"
                :comment="reply"
                :parent-id="comment.cmtId"
                :image-base-path="imageBasePath"
                :replying-to="replyingToId"
                :reply-draft="replyDraft"
                :reply-posting="replyPosting"
                :reply-draft-session-id="replyDraftSessionId"
                :ensure-reply-draft="ensureReplyDraft"
                @reply="openReply"
                @delete="handleDelete"
                @update:reply-draft="replyDraft = $event"
                @submit-reply="submitReply"
                @cancel-reply="closeReply"
              />
            </div>
          </div>
        </template>
        <n-empty v-else-if="!loading" description="暂无讨论" />
      </div>
    </n-spin>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { NButton, NCard, NEmpty, NForm, NSpin, useDialog, useMessage } from 'naive-ui'

import CommentItemView from '@/components/business/CommentItem.vue'
import MarkdownEditor from '@/components/common/MarkdownEditor.vue'
import { createComment, deleteComment, fetchComments } from '@/api/modules/comments'
import type { CommentItem } from '@/api/types'
import { useAuthStore } from '@/stores/modules/auth'
import { useImageDraft } from '@/composables/useImageDraft'

const props = withDefaults(
  defineProps<{
    postType: number
    postIdent: string
    /** Legacy relative-path base for old comments that still use filenames. */
    imageBasePath?: string
  }>(),
  {
    imageBasePath: '',
  },
)

const authStore = useAuthStore()
const message = useMessage()
const dialog = useDialog()

const loading = ref(false)
const posting = ref(false)
const replyPosting = ref(false)
const comments = ref<CommentItem[]>([])
const topContent = ref('')
const replyingToId = ref<number | null>(null)
const replyDraft = ref('')

const {
  draftSessionId: topDraftSessionId,
  ensureDraft: ensureTopDraft,
  abandon: abandonTopDraft,
  clearLocal: clearTopDraft,
} = useImageDraft({ purpose: 'comment' })

const {
  draftSessionId: replyDraftSessionId,
  ensureDraft: ensureReplyDraft,
  abandon: abandonReplyDraft,
  clearLocal: clearReplyDraft,
} = useImageDraft({ purpose: 'comment' })

async function loadComments() {
  if (props.postIdent === '' || props.postIdent == null) return
  loading.value = true
  try {
    const res = await fetchComments(props.postType, props.postIdent)
    comments.value = res.data.comments
  } catch (error: unknown) {
    const err = error as { msg?: string }
    message.error(`加载讨论失败：${err.msg || '未知错误'}`)
  } finally {
    loading.value = false
  }
}

async function openReply(cmtId: number) {
  if (!authStore.isLoggedIn) {
    message.warning('请先登录后再回复')
    return
  }
  if (replyingToId.value === cmtId) {
    await closeReply()
    return
  }
  await abandonReplyDraft()
  clearReplyDraft()
  replyingToId.value = cmtId
  replyDraft.value = ''
}

async function closeReply() {
  await abandonReplyDraft()
  clearReplyDraft()
  replyingToId.value = null
  replyDraft.value = ''
}

async function submitTop() {
  const content = topContent.value.trim()
  if (!content) return
  posting.value = true
  try {
    const res = await createComment({
      postType: props.postType,
      postIdent: props.postIdent,
      content,
      ...(topDraftSessionId.value ? { draftSessionId: topDraftSessionId.value } : {}),
    })
    clearTopDraft()
    comments.value = [{ ...res.data.comment, replies: [] }, ...comments.value]
    topContent.value = ''
    message.success('发表成功')
  } catch (error: unknown) {
    const err = error as { msg?: string }
    message.error(`发表失败：${err.msg || '未知错误'}`)
  } finally {
    posting.value = false
  }
}

async function submitReply(replyToId: number) {
  const content = replyDraft.value.trim()
  if (!content) return
  replyPosting.value = true
  try {
    const res = await createComment({
      postType: props.postType,
      postIdent: props.postIdent,
      content,
      replyToId,
      ...(replyDraftSessionId.value ? { draftSessionId: replyDraftSessionId.value } : {}),
    })
    clearReplyDraft()
    const parent = comments.value.find(
      (item) =>
        item.cmtId === replyToId || item.replies?.some((reply) => reply.cmtId === replyToId),
    )
    if (parent) {
      parent.replies = [...(parent.replies || []), res.data.comment]
    } else {
      await loadComments()
    }
    replyingToId.value = null
    replyDraft.value = ''
    message.success('回复成功')
  } catch (error: unknown) {
    const err = error as { msg?: string }
    message.error(`回复失败：${err.msg || '未知错误'}`)
  } finally {
    replyPosting.value = false
  }
}

function handleDelete(cmtId: number) {
  dialog.warning({
    title: '删除评论',
    content: '确定删除这条评论吗？其回复也会一并删除。',
    positiveText: '删除',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        await deleteComment(cmtId)
        comments.value = comments.value
          .filter((item) => item.cmtId !== cmtId)
          .map((item) => ({
            ...item,
            replies: (item.replies || []).filter((reply) => reply.cmtId !== cmtId),
          }))
        if (replyingToId.value === cmtId) void closeReply()
        message.success('已删除')
      } catch (error: unknown) {
        const err = error as { msg?: string }
        message.error(`删除失败：${err.msg || '未知错误'}`)
        return false
      }
    },
  })
}

watch(
  () => [props.postType, props.postIdent] as const,
  () => {
    void loadComments()
  },
)

onMounted(() => {
  void loadComments()
})
</script>

<style scoped>
.comment-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.comment-section__composer :deep(.n-card-header),
.comment-section__actions {
  font-family: var(--font-sans);
}

.comment-section__actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}

.comment-section__list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.comment {
  padding-bottom: 12px;
  border-bottom: 1px solid var(--n-border-color, rgba(128, 128, 128, 0.2));
}

.comment:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.comment__replies {
  margin: 12px 0 0 52px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

@media (max-width: 768px) {
  .comment__replies {
    margin-left: 28px;
  }
}
</style>
