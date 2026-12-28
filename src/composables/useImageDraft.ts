import { onBeforeUnmount, ref, type Ref } from 'vue'

import {
  abandonImageDraft,
  createImageDraft,
  type CreateDraftPayload,
} from '@/api/modules/images'

/**
 * Owns a server-side image draft session for an editor page.
 * Creates on ensure(); abandons on unmount / abandon().
 */
export function useImageDraft(payload: CreateDraftPayload | (() => CreateDraftPayload) = {}) {
  const draftSessionId: Ref<string> = ref('')
  const creating = ref(false)
  let abandoned = false

  function resolvePayload(): CreateDraftPayload {
    return typeof payload === 'function' ? payload() : payload
  }

  async function ensureDraft(): Promise<string> {
    if (draftSessionId.value) return draftSessionId.value
    if (creating.value) {
      // Wait briefly for in-flight create
      for (let i = 0; i < 40; i++) {
        await new Promise((r) => setTimeout(r, 50))
        if (draftSessionId.value) return draftSessionId.value
      }
    }
    creating.value = true
    abandoned = false
    try {
      const res = await createImageDraft(resolvePayload())
      draftSessionId.value = res.data.draftSessionId
      return draftSessionId.value
    } finally {
      creating.value = false
    }
  }

  async function abandon(): Promise<void> {
    const id = draftSessionId.value
    if (!id || abandoned) return
    abandoned = true
    draftSessionId.value = ''
    try {
      await abandonImageDraft(id)
    } catch {
      // TTL GC will clean up
    }
  }

  /** Clear local id after a successful content submit (server already committed). */
  function clearLocal(): void {
    abandoned = true
    draftSessionId.value = ''
  }

  onBeforeUnmount(() => {
    void abandon()
  })

  return {
    draftSessionId,
    creating,
    ensureDraft,
    abandon,
    clearLocal,
  }
}
