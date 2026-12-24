import request from '@/api/index'
import type { ApiResponse, ProbDetail, ProbListItem, SolDetail } from '../types'

export type ProbCollectionsResponse = ApiResponse<{ probs: ProbListItem[] }>
export type ProbSearchContentResponse = ApiResponse<{ probNos: string[] }>
export type ProbDetailResponse = ApiResponse<ProbDetail>
export type SolDetailResponse = ApiResponse<SolDetail>

export const fetchProbCollections = (): Promise<ProbCollectionsResponse> => {
  return request.get('/probs/collections/')
}

export const searchProbContent = (statement: string): Promise<ProbSearchContentResponse> => {
  return request.post('/probs/collections/search-content', { statement })
}

export const fetchProbDetail = (probNo: string): Promise<ProbDetailResponse> => {
  return request.get(`/probs/collections/${encodeURIComponent(probNo)}`)
}

export const fetchSolDetail = (probNo: string, solNo: number | string): Promise<SolDetailResponse> => {
  return request.get(
    `/probs/collections/${encodeURIComponent(probNo)}/solutions/${encodeURIComponent(String(solNo))}`,
  )
}
