<template>
  <MainLayout>
    <div class="home">
      <n-spin :show="loading">
        <n-result v-if="error" status="error" :title="error" />

        <div v-else-if="home" class="home__body">
          <n-card size="small" class="home__profile">
            <div class="home__identity">
              <div class="home__avatar">
                <n-avatar
                  round
                  :size="72"
                  object-fit="cover"
                  :src="home.user.avatar || undefined"
                />
                <GenderBadge class="home__gender" :gender="home.user.gender" />
              </div>
              <div class="home__meta">
                <div class="home__name-row">
                  <div class="home__name">{{ home.user.userName }}</div>
                  <n-tag v-if="home.user.isAdmin" size="small" type="warning" :bordered="false">
                    管理员
                  </n-tag>
                </div>
                <MarkdownBody
                  v-if="home.user.introduction"
                  class="home__intro"
                  :source="home.user.introduction"
                />
                <n-text v-else depth="3">暂无简介</n-text>
                <n-flex v-if="isOwn" class="home__actions" :size="8">
                  <n-button size="small" secondary @click="goProfileEdit">编辑资料</n-button>
                  <n-button size="small" type="primary" secondary @click="goUpload">
                    上传题目
                  </n-button>
                </n-flex>
                <n-flex
                  v-else-if="authStore.isLoggedIn && home"
                  class="home__actions"
                  :size="8"
                >
                  <n-button size="small" type="primary" secondary @click="goMessage">
                    发私信
                  </n-button>
                </n-flex>
              </div>
            </div>
          </n-card>

          <n-card size="small" title="已通过的题目">
            <n-flex v-if="home.passedProbNos.length" :size="8" :wrap="true">
              <n-button
                v-for="probNo in home.passedProbNos"
                :key="probNo"
                size="small"
                secondary
                class="home__probno"
                @click="goProblem(probNo)"
              >
                {{ probNo }}
              </n-button>
            </n-flex>
            <n-empty v-else description="暂无" />
          </n-card>

          <section class="home__section">
            <h2 class="home__section-title">上传的题目</h2>
            <ProbListTable :probs="home.uploadedProbs" />
          </section>

          <section class="home__section">
            <h2 class="home__section-title">上传的题解</h2>
            <SolListTable :solutions="home.uploadedSolutions" />
          </section>
        </div>
      </n-spin>
    </div>
  </MainLayout>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NAvatar, NButton, NCard, NEmpty, NFlex, NResult, NSpin, NTag, NText } from 'naive-ui'

import MainLayout from '@/layouts/MainLayout.vue'
import GenderBadge from '@/components/common/GenderBadge.vue'
import MarkdownBody from '@/components/common/MarkdownBody.vue'
import ProbListTable from '@/components/business/ProbListTable.vue'
import SolListTable from '@/components/business/SolListTable.vue'
import { fetchHome, fetchUserHome, type HomeData } from '@/api/modules/home'
import { useAuthStore } from '@/stores/modules/auth'
import { usePageTitle } from '@/composables/usePageTitle'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { setPageTitle, clearPageTitle } = usePageTitle()
const loading = ref(false)
const error = ref('')
const home = ref<HomeData | null>(null)

const profileUid = computed(() => {
  if (route.name !== 'UserHome') return null
  const raw = Number(route.params.uid)
  return Number.isInteger(raw) && raw > 0 ? raw : NaN
})

const isOwn = computed(() => {
  if (!home.value || !authStore.isLoggedIn || !authStore.userInfo) return false
  return home.value.user.uid === authStore.userInfo.uid
})

function goProblem(probNo: string) {
  router.push({ name: 'Problem', params: { probNo } })
}

function goProfileEdit() {
  router.push({ name: 'ProfileEdit' })
}

function goUpload() {
  router.push({ name: 'ProblemUpload' })
}

function goMessage() {
  if (!home.value) return
  router.push({ name: 'ChatThread', params: { uid: String(home.value.user.uid) } })
}

async function load() {
  if (route.name === 'UserHome' && Number.isNaN(profileUid.value)) {
    error.value = '用户不存在'
    home.value = null
    clearPageTitle()
    return
  }

  loading.value = true
  error.value = ''
  try {
    const res =
      profileUid.value == null ? await fetchHome() : await fetchUserHome(profileUid.value)
    home.value = res.data
    setPageTitle(res.data.user.userName)
  } catch (err: unknown) {
    const e = err as { msg?: string }
    error.value = e.msg || '加载主页失败'
    home.value = null
    clearPageTitle()
  } finally {
    loading.value = false
  }
}

watch(
  () => [route.name, route.params.uid] as const,
  () => {
    void load()
  },
  { immediate: true },
)
</script>

<style scoped>
.home {
  box-sizing: border-box;
  width: min(1100px, 100%);
  margin: 0 auto;
  padding: 20px 24px 40px;
}

.home__body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.home__identity {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.home__avatar {
  position: relative;
  flex-shrink: 0;
  width: 72px;
  height: 72px;
}

.home__gender {
  position: absolute;
  right: -2px;
  bottom: -2px;
}

.home__name-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}

.home__name {
  font-family: var(--font-sans);
  font-size: 20px;
  font-weight: 700;
}

.home__name-row :deep(.n-tag) {
  font-family: var(--font-sans);
}

.home__intro :deep(p) {
  margin: 0 0 0.4em;
}

.home__intro :deep(p:last-child) {
  margin-bottom: 0;
}

.home__actions {
  margin-top: 12px;
}

.home :deep(.n-card-header),
.home__section-title {
  font-family: var(--font-sans);
}

.home__section-title {
  margin: 0 0 8px;
  font-size: 16px;
  font-weight: 700;
}

.home__probno {
  font-family: var(--font-mono);
}

@media (max-width: 768px) {
  .home {
    padding: 16px 12px 32px;
  }
}
</style>
