export interface User {
  uid: number
  userName: string
  isAdmin: boolean
  gender: number
  introduction: string | null
  avatar: string | null
}

export interface TagRef {
  id: number
  title: string
}

export interface ProbListItem {
  probNo: string
  title: string
  tags: TagRef[]
  isOfficial: boolean
  reviewStatus: number // -1 待审, 0 拒绝, 1 通过
  source: User | null
}

export interface ProbAnswerField {
  label: string
}

/** Judgment mode for one subproblem schema. */
export type AnswerMode = 'exact' | 'antiderivative'

/**
 * Stored answer schema (one subproblem).
 * Each testpoint is `[context, gold]` or a bare gold string.
 */
export interface AnswerSchema {
  label?: string
  tps: Array<[Record<string, unknown>, string] | string>
  mode?: AnswerMode | string
  imag_variables?: string[]
  variables?: string[]
}

export interface ProbDetail extends ProbListItem {
  createdAt: string
  updatedAt: string
  statement: string
  reviewComment: string | null
  answerFields: ProbAnswerField[]
  /** Smallest solNo for this problem, or null when none exist */
  firstSolNo: number | null
  /**
   * Full answer schemas. Only present when the current user may edit the problem.
   */
  answer?: AnswerSchema[]
}

export interface ProbSummary extends ProbListItem {
  createdAt: string
  updatedAt: string
}

export interface SolListItem {
  probNo: string
  solNo: number
  title: string
  source: User | null
}

export interface SolDetail extends SolListItem {
  content: string
  createdAt: string
  updatedAt: string
  prob: ProbSummary
  suggested: SolListItem[]
}

export interface CommentItem {
  cmtId: number
  content: string
  createdAt: string
  postType: number
  postIdent: string
  replyToId: number | null
  user: User | null
  replyToUser: User | null
  canDelete: boolean
  replies?: CommentItem[]
}

export interface PrivateMessageItem {
  msgId: number
  content: string
  createdAt: string
  fromMe: boolean
  sender: User | null
  receiver: User | null
  canDelete: boolean
}

export interface ConversationLastMessage {
  msgId: number
  content: string
  createdAt: string
  fromMe: boolean
}

export interface ConversationItem {
  peer: User
  lastMessage: ConversationLastMessage
  unreadCount: number
}

/** Testpoint status names from the answer checker. */
export type TestpointStatus =
  | 'CORRECT'
  | 'INCORRECT'
  | 'PARSEERR'
  | 'ANSERR'
  | 'EVALERR'
  | 'TIMEOUT'
  | string

export interface ProbSubmitResult {
  probNo: string
  submitId: number
  parsedAnswers: (string | null)[]
  testpoints: TestpointStatus[][]
  isPassed: boolean
  score: number
  rawAnswers: string[]
  answerFields: string[]
  submitter: User | null
}

export interface ApiResponse<T = unknown> {
  msg: string
  data: T
  code?: string
}
