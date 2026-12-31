<template>
  <n-flex align="center" :size="12" class="user-identity" :wrap="false">
    <n-avatar
      round
      :size="avatarSize"
      object-fit="cover"
      :src="user?.avatar || undefined"
    />
    <div class="user-identity__meta">
      <n-text v-if="label" depth="3" class="user-identity__label">{{ label }}</n-text>
      <div>
        <a
          v-if="clickable"
          class="user-identity__name"
          href="#"
          @click.prevent="onClick"
        >
          {{ displayName }}
        </a>
        <span v-else class="user-identity__name user-identity__name--plain">
          {{ displayName }}
        </span>
      </div>
    </div>
  </n-flex>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { NAvatar, NFlex, NText } from 'naive-ui'

import type { User } from '@/api/types'

const props = withDefaults(
  defineProps<{
    user?: User | null
    label?: string
    avatarSize?: number
    /** When true, name is a link that emits click (default navigation is no-op). */
    clickable?: boolean
    fallbackName?: string
  }>(),
  {
    user: null,
    label: '',
    avatarSize: 40,
    clickable: true,
    fallbackName: '未知用户',
  },
)

const emit = defineEmits<{
  click: []
}>()

const router = useRouter()
const displayName = computed(() => props.user?.userName || props.fallbackName)

function onClick() {
  emit('click')
  if (!props.user) return
  router.push({ name: 'UserHome', params: { uid: String(props.user.uid) } })
}
</script>

<style scoped>
.user-identity__label {
  display: block;
  font-size: 12px;
  font-family: var(--font-sans);
}

.user-identity__name {
  color: var(--n-text-color);
  font-weight: 600;
  cursor: pointer;
}

.user-identity__name:hover {
  text-decoration: underline;
}

.user-identity__name--plain {
  cursor: default;
}

.user-identity__name--plain:hover {
  text-decoration: none;
}
</style>
