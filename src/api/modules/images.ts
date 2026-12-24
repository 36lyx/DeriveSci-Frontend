import request from '@/api/index'
import type { ApiResponse, User } from '../types'

export interface ImageItem {
  name: string
  size: number
  mimeType: string | null
  url: string
  uploader: User | null
}

export type ImageListResponse = ApiResponse<{ images: ImageItem[] }>
export type ImageUploadResponse = ApiResponse<{ images: ImageItem[] }>
export type ImageReplaceResponse = ApiResponse<{ image: ImageItem }>

function imagesPath(postType: number, postIdent: string, name?: string) {
  const base = `/images/${postType}/${encodeURIComponent(postIdent)}`
  if (!name) return `${base}/`
  return `${base}/${encodeURIComponent(name)}`
}

export const fetchPostImages = (
  postType: number,
  postIdent: string,
): Promise<ImageListResponse> => {
  return request.get(imagesPath(postType, postIdent))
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
  return request.post(imagesPath(postType, postIdent), formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export const reuploadPostImage = (
  postType: number,
  postIdent: string,
  name: string,
  file: File,
): Promise<ImageReplaceResponse> => {
  const formData = new FormData()
  formData.append('image', file)
  return request.put(imagesPath(postType, postIdent, name), formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export const deletePostImage = (
  postType: number,
  postIdent: string,
  name: string,
): Promise<ApiResponse> => {
  return request.delete(imagesPath(postType, postIdent, name))
}

/** Public URL for embedding / previewing an image file. */
export function postImageUrl(postType: number, postIdent: string, name: string) {
  return `/api${imagesPath(postType, postIdent, name)}`
}
