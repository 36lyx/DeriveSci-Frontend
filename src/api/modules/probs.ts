import request from '@/api/index'
import type { ApiResponse, ProbListItem } from '../types'

export type ProbCollectionsResponse = ApiResponse<{ probs: ProbListItem[] }>
export type ProbSearchContentResponse = ApiResponse<{ probNos: string[] }>

export const fetchProbCollections = (): Promise<ProbCollectionsResponse> => {
  return request.get('/probs/collections/')
}

export const searchProbContent = (statement: string): Promise<ProbSearchContentResponse> => {
  return request.post('/probs/collections/search-content', { statement })
}
