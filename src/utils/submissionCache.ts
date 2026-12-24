import type { ProbSubmitResult } from '@/api/types'

const PREFIX = 'derivesci_submission_'

export function cacheSubmissionResult(result: ProbSubmitResult) {
  try {
    sessionStorage.setItem(`${PREFIX}${result.submitId}`, JSON.stringify(result))
  } catch {
    // sessionStorage may be unavailable; GET fallback still works.
  }
}

export function readCachedSubmission(submitId: number | string): ProbSubmitResult | null {
  try {
    const raw = sessionStorage.getItem(`${PREFIX}${submitId}`)
    if (!raw) return null
    return JSON.parse(raw) as ProbSubmitResult
  } catch {
    return null
  }
}
