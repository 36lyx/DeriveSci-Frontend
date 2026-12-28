import request from '@/api/index'
import type { ApiResponse, CommentItem } from '../types'

export type CommentsListResponse = ApiResponse<{ comments: CommentItem[] }>
export type CommentCreateResponse = ApiResponse<{ comment: CommentItem; isReply: boolean }>

export const fetchComments = (
  postType: number,
  postIdent: string,
): Promise<CommentsListResponse> => {
  return request.get('/comments/', {
    params: { postType, postIdent },
  })
}

export const createComment = (payload: {
  postType: number
  postIdent: string
  content: string
  replyToId?: number | null
  draftSessionId?: string
}): Promise<CommentCreateResponse> => {
  return request.post('/comments/', payload)
}

export const deleteComment = (cmtId: number): Promise<ApiResponse> => {
  return request.delete(`/comments/${cmtId}`)
}
