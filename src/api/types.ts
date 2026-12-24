export interface User {
  uid: number
  userName: string
  isAdmin: boolean
  gender: number
  introduction: string | null
  avatar: string | null
}

export interface ProbListItem {
  probNo: string
  title: string | null
  tags: string[]
  isOfficial: boolean
  reviewStatus: number // -1 待审, 0 拒绝, 1 通过
  source: User | null
}

export interface ProbAnswerField {
  label: string
}

export interface ProbDetail extends ProbListItem {
  createdAt: string
  updatedAt: string
  statement: string
  reviewComment: string | null
  answerFields: ProbAnswerField[]
}

export interface ApiResponse<T = unknown> {
  msg: string
  data: T
  code?: string
}
