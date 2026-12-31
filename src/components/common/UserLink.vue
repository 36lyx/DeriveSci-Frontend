<template>
  <n-flex
    v-if="user"
    class="user-link"
    align="center"
    :size="8"
    :wrap="false"
    @click.stop="go"
  >
    <n-avatar round :size="size" object-fit="cover" :src="user.avatar || undefined" />
    <span class="user-link__name">{{ user.userName }}</span>
  </n-flex>
  <n-text v-else depth="3">{{ fallback }}</n-text>
</template>

<script setup lang="ts">
import { NAvatar, NFlex, NText } from 'naive-ui'
import { useRouter } from 'vue-router'

import type { User } from '@/api/types'

const props = withDefaults(
  defineProps<{
    user?: User | null
    size?: number
    fallback?: string
  }>(),
  {
    user: null,
    size: 24,
    fallback: '—',
  },
)

const router = useRouter()

function go() {
  if (!props.user) return
  router.push({ name: 'UserHome', params: { uid: String(props.user.uid) } })
}
</script>

<style scoped>
.user-link {
  width: max-content;
  max-width: 100%;
  cursor: pointer;
}

.user-link__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-link:hover .user-link__name {
  text-decoration: underline;
}
</style>
