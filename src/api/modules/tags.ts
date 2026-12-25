import request from '@/api/index'
import type { ApiResponse, ProbListItem, TagRef } from '../types'

export interface TagDetail {
  id: number
  title: string
  description: string
  parents: TagRef[]
  children: TagRef[]
}

export type TagDetailResponse = ApiResponse<{
  tag: TagDetail
  probs: ProbListItem[]
}>

export type TagListResponse = ApiResponse<{ tags: TagRef[] }>

export const fetchTagList = (): Promise<TagListResponse> => {
  return request.get('/probs/tags/')
}

export const fetchTagDetail = (tagId: number | string): Promise<TagDetailResponse> => {
  return request.get(`/probs/tags/${encodeURIComponent(String(tagId))}`)
}
