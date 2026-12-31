import request from '@/api/index'
import type { ApiResponse, User } from '../types'

export interface ImageAssetItem {
  id: string
  url: string
  originalName: string
  name: string
  size: number
  mimeType: string | null
  ownerType: string | null
  ownerId: string | null
  createdAt?: string
  uploader: User | null
}

export type ImageListResponse = ApiResponse<{ images: ImageAssetItem[] }>
export type ImageUploadResponse = ApiResponse<{ images: ImageAssetItem[] }>
export type ImageReplaceResponse = ApiResponse<{ image: ImageAssetItem }>
export type DraftSessionResponse = ApiResponse<{
  draftSessionId: string
  purpose: string | null
  intendedOwnerType: string | null
  intendedOwnerId: string | null
  createdAt: string
  expiresAt: string
}>

export type ImageOwnerType =
  | 'problem'
  | 'solution'
  | 'article'
  | 'comment'
  | 'message'
  | 'user'
  | 'avatar'

export interface CreateDraftPayload {
  purpose?: string
  intendedOwnerType?: ImageOwnerType
  intendedOwnerId?: string
}

export const createImageDraft = (
  payload: CreateDraftPayload = {},
): Promise<DraftSessionResponse> => {
  return request.post('/images/drafts', payload)
}

export const abandonImageDraft = (sessionId: string): Promise<ApiResponse> => {
  return request.delete(`/images/drafts/${encodeURIComponent(sessionId)}`)
}

export const uploadDraftImages = (
  sessionId: string,
  files: File[],
): Promise<ImageUploadResponse> => {
  const formData = new FormData()
  for (const file of files) {
    formData.append('images', file)
  }
  return request.post(`/images/drafts/${encodeURIComponent(sessionId)}/files`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export const commitImageDraft = (
  sessionId: string,
  payload: { ownerType: ImageOwnerType; ownerId: string; markdown?: string },
): Promise<ImageListResponse> => {
  return request.post(`/images/drafts/${encodeURIComponent(sessionId)}/commit`, payload)
}

export const fetchOwnerImages = (
  ownerType: ImageOwnerType,
  ownerId: string,
): Promise<ImageListResponse> => {
  return request.get('/images/', {
    params: { ownerType, ownerId },
  })
}

export const reuploadImageAsset = (
  imageId: string,
  file: File,
): Promise<ImageReplaceResponse> => {
  const formData = new FormData()
  formData.append('image', file)
  return request.put(`/images/${encodeURIComponent(imageId)}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export const deleteImageAsset = (imageId: string): Promise<ApiResponse> => {
  return request.delete(`/images/${encodeURIComponent(imageId)}`)
}

export function imageAssetUrl(imageId: string) {
  return `/api/images/${encodeURIComponent(imageId)}`
}
