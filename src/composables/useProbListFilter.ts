import { computed, reactive, ref, watch, type Ref } from 'vue'
import type { ProbListItem } from '@/api/types'
import { useAuthStore } from '@/stores/modules/auth'

export type ProbListFilters = {
  probNo: string
  title: string
  statement: string
  /** Tag titles to match (AND). */
  tags: string[]
  sources: string[]
  probType: string
  reviewStatus: string
}

function normalize(value: string | null | undefined) {
  return (value || '').toLowerCase().trim()
}

export function useProbListFilter(allProbs: Ref<ProbListItem[]>) {
  const authStore = useAuthStore()
  const contentMatchedNos = ref<string[] | null>(null)

  const filters = reactive<ProbListFilters>({
    probNo: '',
    title: '',
    statement: '',
    tags: [],
    sources: [],
    probType: 'all',
    reviewStatus: 'all',
  })

  const filteredProbs = computed(() => {
    const qNo = normalize(filters.probNo)
    const qTitle = normalize(filters.title)
    const wantTags = filters.tags.map((tag) => normalize(tag)).filter(Boolean)
    const wantSources = filters.sources.map((source) => normalize(source)).filter(Boolean)
    const contentSet = contentMatchedNos.value ? new Set(contentMatchedNos.value) : null

    return allProbs.value.filter((prob) => {
      if (contentSet && !contentSet.has(prob.probNo)) return false
      if (qNo && !normalize(prob.probNo).includes(qNo)) return false
      if (qTitle && !normalize(prob.title).includes(qTitle)) return false

      if (wantTags.length) {
        const have = prob.tags.map((tag) => normalize(tag.title))
        if (!wantTags.every((tag) => have.includes(tag))) return false
      }

      if (wantSources.length) {
        const sourceName = normalize(prob.source?.userName)
        if (!wantSources.some((source) => sourceName.includes(source))) return false
      }

      if (filters.probType === 'official' && !prob.isOfficial) return false
      if (filters.probType === 'unofficial' && prob.isOfficial) return false

      if (authStore.isAdmin) {
        if (filters.reviewStatus === 'toreview' && prob.reviewStatus !== -1) return false
        if (filters.reviewStatus === 'accepted' && prob.reviewStatus !== 1) return false
        if (filters.reviewStatus === 'rejected' && prob.reviewStatus !== 0) return false
      }

      return true
    })
  })

  watch(
    () => filters.statement,
    (value) => {
      if (!value.trim()) contentMatchedNos.value = null
    },
  )

  return {
    filters,
    filteredProbs,
    contentMatchedNos,
  }
}
