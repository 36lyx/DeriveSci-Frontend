<template>
  <n-layout-header class="header" bordered>
    <n-flex class="header__container" align="center" justify="space-between">
      <n-flex align="center">
        <n-avatar round :size="36" object-fit="cover" src="/favicon-inverted.svg" />
        <n-text strong>DeriveSci</n-text>
      </n-flex>
      <n-flex align="center">
        <n-menu
          v-if="!mobile"
          :options="menuOptions"
          @update:value="handleMenu"
          class="header__menu"
          mode="horizontal"
        />
        <n-button v-if="mobile" quaternary circle @click="showMenu = true">
          <n-icon :size="18"><MenuOutline /></n-icon>
        </n-button>
        <n-dropdown
          v-if="authStore.isLoggedIn"
          trigger="hover"
          :options="userMenuOptions"
          @select="handleUserMenu"
        >
          <n-flex align="center" :size="8" class="header__user">
            <n-avatar
              round
              size="medium"
              object-fit="cover"
              :src="authStore.userInfo?.avatar || undefined"
            />
            <n-text>{{ authStore.userInfo?.userName }}</n-text>
          </n-flex>
        </n-dropdown>
        <n-button v-else type="primary" ghost>登录 / 注册</n-button>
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
import { h, ref } from 'vue'
import type { Component } from 'vue'
import { useRouter } from 'vue-router'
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
  useDialog,
  useMessage,
} from 'naive-ui'
import type { DropdownOption, MenuOption } from 'naive-ui'
import {
  MenuOutline,
  LayersOutline,
  ChatbubbleEllipsesOutline,
  LogOutOutline,
  PersonRemoveOutline,
} from '@vicons/ionicons5'

import { useAuthStore } from '@/stores/modules/auth'
import { useResponsive } from '@/composables/useResponsive'

const authStore = useAuthStore()
const router = useRouter()
const dialog = useDialog()
const message = useMessage()
const { mobile } = useResponsive()

const renderIcon = (icon: Component) => {
  return () => h(NIcon, null, { default: () => h(icon) })
}

const menuOptions: MenuOption[] = [
  {
    label: '题集',
    key: 'Collection',
    icon: renderIcon(LayersOutline),
  },
  {
    label: '私信',
    key: 'Chat',
    icon: renderIcon(ChatbubbleEllipsesOutline),
  },
]

const userMenuOptions: DropdownOption[] = [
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
  const d = dialog.error({
    title: '确认注销账户吗？',
    content: '注销后，您的所有数据将被永久删除且无法恢复，请谨慎操作。',
    positiveText: '确认注销',
    negativeText: '取消',
    closable: false,
    maskClosable: false,
    onPositiveClick: () => {
      d.loading = true
      return new Promise((resolve) => {
        setTimeout(async () => {
          try {
            await authStore.unregister()
            router.push({ name: 'Login' })
            resolve(true)
          } catch (error) {
            message.error(`注销失败：${error}`)
            resolve(false)
          }
        }, 1500)
      })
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
}

.header__menu {
  width: max-content;
}

.header__user {
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
}

.header__user:hover {
  background-color: var(--n-color-hover, rgba(128, 128, 128, 0.1));
}
</style>
