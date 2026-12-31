<template>
  <MainLayout>
    <div class="profile-edit">
      <n-card title="编辑资料" size="small">
        <n-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-placement="left"
          label-width="96"
          require-mark-placement="right-hanging"
        >
          <n-form-item label="用户名" path="userName">
            <n-input
              v-model:value="form.userName"
              :input-props="{ autocomplete: 'username', spellcheck: 'false' }"
            />
          </n-form-item>
          <n-form-item label="性别" path="gender">
            <GenderSelect v-model:value="form.gender" />
          </n-form-item>
          <n-form-item label="简介" path="introduction" :show-feedback="false">
            <MarkdownEditor
              v-model="form.introduction"
              :draft-session-id="draftSessionId"
              :ensure-draft-session="ensureDraft"
              height="320px"
              placeholder="以 Markdown 格式输入简介"
            />
          </n-form-item>
          <n-form-item label="头像">
            <n-upload
              class="profile-edit__avatar-upload"
              :default-upload="false"
              :max="1"
              accept="image/*"
              :show-file-list="false"
              @change="handleAvatarChange"
            >
              <button type="button" class="profile-edit__avatar-btn" aria-label="更换头像">
                <n-avatar round :size="72" object-fit="cover" :src="avatarPreview" />
                <span class="profile-edit__avatar-hint">更换</span>
              </button>
            </n-upload>
          </n-form-item>
          <n-form-item label="当前密码" path="currentPassword">
            <n-input
              v-model:value="form.currentPassword"
              type="password"
              show-password-on="click"
              placeholder="修改密码时必填"
              :input-props="{ autocomplete: 'current-password' }"
            />
          </n-form-item>
          <n-form-item label="新密码" path="password">
            <n-input
              v-model:value="form.password"
              type="password"
              show-password-on="click"
              placeholder="留空则不修改"
              :input-props="{ autocomplete: 'new-password' }"
            />
          </n-form-item>
          <n-form-item label="确认新密码" path="passwordConfirmation">
            <n-input
              v-model:value="form.passwordConfirmation"
              type="password"
              show-password-on="click"
              :input-props="{ autocomplete: 'new-password' }"
            />
          </n-form-item>
          <div class="profile-edit__actions">
            <n-button @click="goBack">取消</n-button>
            <n-button type="primary" :loading="submitting" @click="handleSubmit">保存</n-button>
          </div>
        </n-form>
      </n-card>
    </div>
  </MainLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  NAvatar,
  NButton,
  NCard,
  NForm,
  NFormItem,
  NInput,
  NUpload,
  useMessage,
} from 'naive-ui'
import type { FormInst, FormRules, UploadFileInfo } from 'naive-ui'

import MainLayout from '@/layouts/MainLayout.vue'
import GenderSelect from '@/components/forms/GenderSelect.vue'
import MarkdownEditor from '@/components/common/MarkdownEditor.vue'
import { updateProfile } from '@/api/modules/auth'
import { useImageDraft } from '@/composables/useImageDraft'
import { useAuthStore } from '@/stores/modules/auth'

const router = useRouter()
const message = useMessage()
const authStore = useAuthStore()

const { draftSessionId, ensureDraft, abandon, clearLocal } = useImageDraft({
  purpose: 'profile',
  intendedOwnerType: 'user',
})

const formRef = ref<FormInst | null>(null)
const submitting = ref(false)
const avatarFile = ref<File | null>(null)
const avatarObjectUrl = ref('')

const form = reactive({
  userName: '',
  gender: null as number | null,
  introduction: '',
  currentPassword: '',
  password: '',
  passwordConfirmation: '',
})

const avatarPreview = computed(
  () => avatarObjectUrl.value || authStore.userInfo?.avatar || undefined,
)

const rules: FormRules = {
  userName: [{ required: true, message: '请填写用户名', trigger: ['blur', 'input'] }],
  passwordConfirmation: [
    {
      validator: () => {
        if (!form.password && !form.passwordConfirmation) return true
        return form.password === form.passwordConfirmation
      },
      message: '两次输入的新密码不一致',
      trigger: ['blur', 'input'],
    },
  ],
}

function fillForm() {
  const user = authStore.userInfo
  if (!user) return
  form.userName = user.userName
  form.gender = user.gender || null
  form.introduction = user.introduction || ''
}

function handleAvatarChange(options: { file: UploadFileInfo }) {
  const file = options.file.file
  avatarFile.value = file ?? null
  if (avatarObjectUrl.value) URL.revokeObjectURL(avatarObjectUrl.value)
  avatarObjectUrl.value = file ? URL.createObjectURL(file) : ''
}

async function goBack() {
  await abandon()
  const uid = authStore.userInfo?.uid
  if (uid) router.push({ name: 'UserHome', params: { uid: String(uid) } })
  else router.push({ name: 'Dashboard' })
}

async function handleSubmit() {
  try {
    await formRef.value?.validate()
  } catch {
    return
  }
  if ((form.password || form.passwordConfirmation) && !form.currentPassword) {
    message.warning('修改密码需要填写当前密码')
    return
  }

  submitting.value = true
  try {
    const res = await updateProfile({
      userName: form.userName.trim(),
      gender: form.gender,
      introduction: form.introduction,
      currentPassword: form.currentPassword || undefined,
      password: form.password || undefined,
      passwordConfirmation: form.passwordConfirmation || undefined,
      avatar: avatarFile.value,
      draftSessionId: draftSessionId.value || undefined,
    })
    clearLocal()
    authStore.userInfo = res.data.user
    message.success('资料已保存')
    const uid = res.data.user.uid
    router.push({ name: 'UserHome', params: { uid: String(uid) } })
  } catch (err: unknown) {
    const e = err as { msg?: string }
    message.error(e.msg || '保存失败')
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  if (!authStore.userInfo) await authStore.fetchCurrentUser()
  fillForm()
})
</script>

<style scoped>
.profile-edit {
  box-sizing: border-box;
  width: min(960px, 100%);
  margin: 0 auto;
  padding: 20px 24px 40px;
}

.profile-edit :deep(.n-card-header),
.profile-edit :deep(.n-form-item-label) {
  font-family: var(--font-sans);
}

.profile-edit__avatar-upload {
  width: 72px;
  height: 72px;
  flex: 0 0 72px;
}

.profile-edit__avatar-upload :deep(.n-upload-trigger) {
  width: 72px;
  height: 72px;
}

.profile-edit__avatar-btn {
  position: relative;
  display: block;
  width: 72px;
  height: 72px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  overflow: hidden;
  cursor: pointer;
  background: transparent;
}

.profile-edit__avatar-btn :deep(.n-avatar) {
  display: block;
  width: 72px;
  height: 72px;
  min-width: 72px;
  min-height: 72px;
  flex: 0 0 72px;
  border-radius: 50%;
}

.profile-edit__avatar-btn :deep(.n-avatar img) {
  width: 72px;
  height: 72px;
  object-fit: cover;
}

.profile-edit__avatar-hint {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: #fff;
  font-family: var(--font-sans);
  font-size: 12px;
  background: rgba(0, 0, 0, 0.45);
  opacity: 0;
  transition: opacity 0.15s ease;
}

.profile-edit__avatar-btn:hover .profile-edit__avatar-hint,
.profile-edit__avatar-btn:focus-visible .profile-edit__avatar-hint {
  opacity: 1;
}

.profile-edit__actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

@media (max-width: 768px) {
  .profile-edit {
    padding: 16px 12px 32px;
  }
}
</style>
