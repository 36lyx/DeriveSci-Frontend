import request from '@/api/index'
import type { ApiResponse } from '../types'

export interface ImageItem {
  name: string
  size: number
  mimeType: string | null
  url: string
}

export type ImageListResponse = ApiResponse<{ images: ImageItem[] }>
export type ImageUploadResponse = ApiResponse<{ images: ImageItem[] }>

export const fetchPostImages = (
  postType: number,
  postIdent: string,
): Promise<ImageListResponse> => {
  return request.get(`/images/${postType}/${encodeURIComponent(postIdent)}/`, {
    baseURL: '/',
  })
}

export const uploadPostImages = (
  postType: number,
  postIdent: string,
  files: File[],
): Promise<ImageUploadResponse> => {
  const formData = new FormData()
  for (const file of files) {
    formData.append('images', file)
  }
  return request.post(
    `/images/${postType}/${encodeURIComponent(postIdent)}/`,
    formData,
    {
      baseURL: '/',
      headers: { 'Content-Type': 'multipart/form-data' },
    },
  )
}
