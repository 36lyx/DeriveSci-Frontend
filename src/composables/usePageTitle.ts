import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

export interface PageTitleParts {
  /** Shown in monospace, typically a problem number */
  mono?: string
  /** Remaining title text */
  text?: string
}

const overrideTitle = ref<PageTitleParts | string | null>(null)

function partsToString(parts: PageTitleParts | string | null | undefined) {
  if (parts == null) return ''
  if (typeof parts === 'string') return parts
  return [parts.mono, parts.text].filter(Boolean).join(' ')
}

function formatDocumentTitle(title: string | null | undefined) {
  return title ? `${title} - DeriveSci` : 'DeriveSci'
}

export function usePageTitle() {
  const route = useRoute()

  const pageTitle = computed(() => {
    if (overrideTitle.value != null) {
      const text = partsToString(overrideTitle.value)
      if (text) return text
    }
    return (route.meta.title as string | undefined) || ''
  })

  const pageTitleMono = computed(() => {
    if (overrideTitle.value && typeof overrideTitle.value === 'object') {
      return overrideTitle.value.mono || ''
    }
    return ''
  })

  const pageTitleText = computed(() => {
    if (overrideTitle.value == null) {
      return (route.meta.title as string | undefined) || ''
    }
    if (typeof overrideTitle.value === 'string') return overrideTitle.value
    return overrideTitle.value.text || ''
  })

  function setPageTitle(title: PageTitleParts | string | null) {
    overrideTitle.value = title
    const base =
      partsToString(title) || ((route.meta.title as string | undefined) || '')
    document.title = formatDocumentTitle(base || null)
  }

  function clearPageTitle() {
    overrideTitle.value = null
    document.title = formatDocumentTitle(route.meta.title as string | undefined)
  }

  watch(
    () => route.fullPath,
    () => {
      overrideTitle.value = null
    },
  )

  return { pageTitle, pageTitleMono, pageTitleText, setPageTitle, clearPageTitle }
}
