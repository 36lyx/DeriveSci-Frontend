import request from '@/api/index'
import type { ApiResponse, ProbListItem, SolListItem, User } from '../types'

export interface HomeData {
  user: User
  passedProbNos: string[]
  uploadedProbs: ProbListItem[]
  uploadedSolutions: SolListItem[]
}

export const fetchHome = (): Promise<ApiResponse<HomeData>> => {
  return request.get('/auth/home')
}

export const fetchUserHome = (uid: number | string): Promise<ApiResponse<HomeData>> => {
  return request.get(`/users/${encodeURIComponent(String(uid))}`)
}
