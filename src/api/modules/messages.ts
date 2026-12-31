import request from '@/api/index'
import type {
  ApiResponse,
  ConversationItem,
  PrivateMessageItem,
  User,
} from '../types'

export type ConversationsResponse = ApiResponse<{ conversations: ConversationItem[] }>
export type UnreadCountResponse = ApiResponse<{ unreadCount: number }>
export type ThreadResponse = ApiResponse<{ peer: User; messages: PrivateMessageItem[] }>
export type SendMessageResponse = ApiResponse<{ message: PrivateMessageItem }>

export const fetchConversations = (): Promise<ConversationsResponse> => {
  return request.get('/messages/')
}

export const fetchUnreadMessageCount = (): Promise<UnreadCountResponse> => {
  return request.get('/messages/unread-count')
}

export const fetchMessageThread = (peerUid: number): Promise<ThreadResponse> => {
  return request.get(`/messages/${peerUid}`)
}

export const sendMessage = (
  peerUid: number,
  payload: { content: string; draftSessionId?: string },
): Promise<SendMessageResponse> => {
  return request.post(`/messages/${peerUid}`, payload)
}

export const deleteMessage = (msgId: number): Promise<ApiResponse> => {
  return request.delete(`/messages/items/${msgId}`)
}
