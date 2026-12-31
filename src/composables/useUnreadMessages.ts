import { computed, ref, watch } from 'vue'

import { fetchUnreadMessageCount } from '@/api/modules/messages'
import { useAuthStore } from '@/stores/modules/auth'

const unreadCount = ref(0)
const loading = ref(false)
let watchBound = false

/**
 * Shared unread-DM count for Navbar badge and message pages.
 * Manual refresh only — call refreshUnread() after list/thread loads.
 */
export function useUnreadMessages() {
  const authStore = useAuthStore()

  if (!watchBound) {
    watchBound = true
    watch(
      () => authStore.isLoggedIn,
      (loggedIn) => {
        if (loggedIn) void refreshUnread()
        else unreadCount.value = 0
      },
      { immediate: true },
    )
  }

  async function refreshUnread(): Promise<void> {
    if (!authStore.isLoggedIn) {
      unreadCount.value = 0
      return
    }
    loading.value = true
    try {
      const res = await fetchUnreadMessageCount()
      unreadCount.value = res.data.unreadCount
    } catch {
      // Keep last known count; navbar should not spam errors.
    } finally {
      loading.value = false
    }
  }

  const hasUnread = computed(() => unreadCount.value > 0)

  return {
    unreadCount,
    hasUnread,
    loading,
    refreshUnread,
  }
}
