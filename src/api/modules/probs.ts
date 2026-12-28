import request from '@/api/index'
import type {
  AnswerSchema,
  ApiResponse,
  ProbDetail,
  ProbListItem,
  ProbSubmitResult,
  SolDetail,
} from '../types'

export type ProbCollectionsResponse = ApiResponse<{ probs: ProbListItem[] }>
export type ProbSearchContentResponse = ApiResponse<{ probNos: string[] }>
export type ProbDetailResponse = ApiResponse<ProbDetail>
export type SolDetailResponse = ApiResponse<SolDetail>

export interface ProbCreatePayload {
  probNo: string
  title: string
  statement: string
  /** Tag titles (not ids). */
  tags?: string[]
  /** Full answer schemas; omit or pass [] for no answer. */
  answer?: AnswerSchema[]
  isOfficial?: boolean
  /** Bind images uploaded in this draft session. */
  draftSessionId?: string
}

export interface ProbEditPayload {
  title?: string
  statement?: string
  /** Tag titles (not ids). */
  tags?: string[]
  /** Full answer schemas; if present, replaces stored answer. */
  answer?: AnswerSchema[]
  /** Bind images uploaded in this draft session. */
  draftSessionId?: string
}

export const fetchProbCollections = (): Promise<ProbCollectionsResponse> => {
  return request.get('/probs/collections/')
}

export const createProb = (payload: ProbCreatePayload): Promise<ProbDetailResponse> => {
  return request.post('/probs/collections/', payload)
}

export const searchProbContent = (statement: string): Promise<ProbSearchContentResponse> => {
  return request.post('/probs/collections/search-content', { statement })
}

export const fetchProbDetail = (probNo: string): Promise<ProbDetailResponse> => {
  return request.get(`/probs/collections/${encodeURIComponent(probNo)}`)
}

export const updateProb = (
  probNo: string,
  payload: ProbEditPayload,
): Promise<ProbDetailResponse> => {
  return request.put(`/probs/collections/${encodeURIComponent(probNo)}`, payload)
}

export const deleteProb = (
  probNo: string,
  confirmProbNo: string,
): Promise<ApiResponse> => {
  return request.delete(`/probs/collections/${encodeURIComponent(probNo)}`, {
    data: { probNo: confirmProbNo },
  })
}

export type ProbSetOfficialResponse = ApiResponse<{ isOfficial: boolean }>

export const setProbOfficial = (
  probNo: string,
  isOfficial?: boolean,
): Promise<ProbSetOfficialResponse> => {
  const payload = isOfficial === undefined ? {} : { isOfficial }
  return request.post(
    `/probs/collections/${encodeURIComponent(probNo)}/set-official`,
    payload,
  )
}

export interface SolCreatePayload {
  title: string
  content: string
  /** Bind images uploaded in this draft session. */
  draftSessionId?: string
}

export interface SolEditPayload {
  title?: string
  content?: string
  /** Bind images uploaded in this draft session. */
  draftSessionId?: string
}

export const createSol = (
  probNo: string,
  payload: SolCreatePayload,
): Promise<SolDetailResponse> => {
  return request.post(
    `/probs/collections/${encodeURIComponent(probNo)}/solutions/`,
    payload,
  )
}

export const fetchSolDetail = (probNo: string, solNo: number | string): Promise<SolDetailResponse> => {
  return request.get(
    `/probs/collections/${encodeURIComponent(probNo)}/solutions/${encodeURIComponent(String(solNo))}`,
  )
}

export const updateSol = (
  probNo: string,
  solNo: number | string,
  payload: SolEditPayload,
): Promise<SolDetailResponse> => {
  return request.put(
    `/probs/collections/${encodeURIComponent(probNo)}/solutions/${encodeURIComponent(String(solNo))}`,
    payload,
  )
}

export const deleteSol = (
  probNo: string,
  solNo: number | string,
  confirmTitle: string,
): Promise<ApiResponse> => {
  return request.delete(
    `/probs/collections/${encodeURIComponent(probNo)}/solutions/${encodeURIComponent(String(solNo))}`,
    { data: { title: confirmTitle } },
  )
}

export type ProbSubmitResponse = ApiResponse<ProbSubmitResult>

export const submitProbAnswer = (
  probNo: string,
  answer: string | string[],
): Promise<ProbSubmitResponse> => {
  return request.post(`/probs/collections/${encodeURIComponent(probNo)}/submit`, { answer })
}

export const fetchSubmission = (submitId: number | string): Promise<ProbSubmitResponse> => {
  return request.get(`/probs/submissions/${encodeURIComponent(String(submitId))}`)
}
