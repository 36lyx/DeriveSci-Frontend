<template>
  <n-layout-header class="header" bordered>
    <n-flex class="header__container" align="center" justify="space-between" :wrap="false">
      <n-flex class="header__left" align="center" :size="12" :wrap="false">
        <n-avatar
          class="header__brand"
          round
          :size="36"
          object-fit="cover"
          src="/favicon-inverted.svg"
          @click="goHome"
        />
        <n-text
          v-if="pageTitle"
          class="header__title"
          strong
          :title="pageTitle"
        >
          <span v-if="pageTitleMono" class="header__title-mono">{{ pageTitleMono }}</span>
          <span
            v-if="pageTitleText"
            class="header__title-text"
            :class="{ 'header__title-text--after-mono': !!pageTitleMono }"
          >
            {{ pageTitleText }}
          </span>
        </n-text>
      </n-flex>
      <n-flex class="header__right" align="center" :wrap="false">
        <n-menu
          v-if="!mobile"
          :options="menuOptions"
          @update:value="handleMenu"
          class="header__menu"
          mode="horizontal"
        />
        <n-badge v-if="mobile" :show="authStore.isLoggedIn && hasUnread" dot type="error">
          <n-button quaternary circle @click="showMenu = true">
            <n-icon :size="18"><MenuOutline /></n-icon>
          </n-button>
        </n-badge>
        <n-dropdown
          v-if="authStore.isLoggedIn"
          trigger="hover"
          :options="userMenuOptions"
          @select="handleUserMenu"
        >
          <n-flex align="center" :size="8" class="header__user" :wrap="false">
            <n-avatar
              round
              size="medium"
              object-fit="cover"
              :src="authStore.userInfo?.avatar || undefined"
            />
            <n-text class="header__user-name">{{ authStore.userInfo?.userName }}</n-text>
          </n-flex>
        </n-dropdown>
        <n-button v-else type="primary" ghost @click="goLogin">登录 / 注册</n-button>
      </n-flex>
    </n-flex>
  </n-layout-header>
  <n-drawer v-model:show="showMenu" :trap-focus="false" placement="top">
    <n-drawer-content title="菜单">
      <n-menu :options="menuOptions" @update:value="handleMobileMenu" />
    </n-drawer-content>
  </n-drawer>
</template>

<script setup lang="ts">
import { computed, h, ref } from 'vue'
import type { Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  NLayoutHeader,
  NFlex,
  NMenu,
  NDrawer,
  NDrawerContent,
  NAvatar,
  NIcon,
  NDropdown,
  NButton,
  NText,
  NInput,
  NBadge,
  useDialog,
  useMessage,
} from 'naive-ui'
import type { DropdownOption, MenuOption } from 'naive-ui'
import {
  MenuOutline,
  LayersOutline,
  ChatbubbleEllipsesOutline,
  CloudUploadOutline,
  LogOutOutline,
  PersonOutline,
  PersonRemoveOutline,
} from '@vicons/ionicons5'

import { useAuthStore } from '@/stores/modules/auth'
import { usePageTitle } from '@/composables/usePageTitle'
import { useResponsive } from '@/composables/useResponsive'
import { useUnreadMessages } from '@/composables/useUnreadMessages'

const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()
const dialog = useDialog()
const message = useMessage()
const { mobile } = useResponsive()
const { pageTitle, pageTitleMono, pageTitleText } = usePageTitle()
const { hasUnread } = useUnreadMessages()

function goHome() {
  router.push({ name: 'Dashboard' })
}

function goLogin() {
  router.push({ name: 'Login', query: { redirect: route.fullPath } })
}

const renderIcon = (icon: Component) => {
  return () => h(NIcon, null, { default: () => h(icon) })
}

function renderChatLabel() {
  return () =>
    h(
      'span',
      { class: 'header__chat-label' },
      [
        '私信',
        hasUnread.value
          ? h(NBadge, {
              dot: true,
              type: 'error',
              class: 'header__chat-dot',
            })
          : null,
      ],
    )
}

const menuOptions = computed<MenuOption[]>(() => [
  {
    label: '题集',
    key: 'Collection',
    icon: renderIcon(LayersOutline),
  },
  {
    label: authStore.isLoggedIn ? renderChatLabel() : '私信',
    key: 'Chat',
    icon: renderIcon(ChatbubbleEllipsesOutline),
  },
])

const userMenuOptions: DropdownOption[] = [
  {
    label: '个人主页',
    key: 'home',
    icon: renderIcon(PersonOutline),
  },
  {
    label: '上传题目',
    key: 'upload',
    icon: renderIcon(CloudUploadOutline),
  },
  {
    label: '登出',
    key: 'logout',
    icon: renderIcon(LogOutOutline),
  },
  {
    label: '注销',
    key: 'unregister',
    icon: renderIcon(PersonRemoveOutline),
  },
]

const showMenu = ref(false)

function handleMenu(key: string) {
  router.push({ name: key })
}

function handleMobileMenu(key: string) {
  showMenu.value = false
  router.push({ name: key })
}

async function handleUserMenu(key: string | number) {
  if (key === 'home') {
    const uid = authStore.userInfo?.uid
    if (uid != null) {
      router.push({ name: 'UserHome', params: { uid: String(uid) } })
    } else {
      router.push({ name: 'Dashboard' })
    }
    return
  }
  if (key === 'upload') {
    router.push({ name: 'ProblemUpload' })
    return
  }
  if (key === 'logout') {
    await handleLogout()
    return
  }
  if (key === 'unregister') {
    handleUnregister()
  }
}

async function handleLogout() {
  await authStore.logout()
  router.push({ name: 'Login' })
}

function handleUnregister() {
  const password = ref('')
  const d = dialog.error({
    title: '确认注销账户吗？',
    content: () =>
      h('div', { style: 'display: flex; flex-direction: column; gap: 12px;' }, [
        h('p', null, '注销后，您的所有数据将被永久删除且无法恢复，请谨慎操作。'),
        h(NInput, {
          type: 'password',
          showPasswordOn: 'click',
          placeholder: '请输入当前密码以确认注销',
          defaultValue: '',
          inputProps: { autocomplete: 'current-password' },
          onUpdateValue: (value: string) => {
            password.value = value
          },
        }),
      ]),
    positiveText: '确认注销',
    negativeText: '取消',
    closable: false,
    maskClosable: false,
    onPositiveClick: async () => {
      if (!password.value) {
        message.warning('请输入密码')
        return false
      }
      d.loading = true
      try {
        await authStore.unregister(password.value)
        router.push({ name: 'Login' })
        return true
      } catch (error: unknown) {
        const err = error as { response?: { data?: { msg?: string } }; msg?: string }
        message.error(`注销失败：${err.response?.data?.msg || err.msg || '未知错误'}`)
        return false
      } finally {
        d.loading = false
      }
    },
    onNegativeClick: () => {
      message.info('已取消操作')
    },
  })
}
</script>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 1000;
  height: 56px;
}

.header__container {
  height: 100%;
  padding: 0 20px 0 10px;
  flex-wrap: nowrap;
  min-width: 0;
}

.header__left {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
}

.header__right {
  flex: 0 0 auto;
  flex-shrink: 0;
}

.header__brand {
  flex-shrink: 0;
  cursor: pointer;
}

.header__title {
  flex: 1 1 auto;
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--font-sans);
  font-size: 16px;
}

.header__title-mono {
  font-family: var(--font-mono);
}

.header__title-text--after-mono {
  margin-left: 0.5em;
}

.header__menu {
  width: max-content;
  flex-shrink: 0;
}

.header__user {
  flex-shrink: 0;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
}

.header__user-name {
  white-space: nowrap;
}

.header__user:hover {
  background-color: var(--n-color-hover, rgba(128, 128, 128, 0.1));
}

.header__chat-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.header__chat-dot {
  margin-left: 0;
}
</style>
