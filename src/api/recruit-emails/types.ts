// GET /admin/emails 항목 (AdminEmailResponse)
export interface RecruitEmailResponse {
  id: number
  // 저장할 때 앞뒤 공백 제거·소문자로 정규화된 값
  email: string
  // 시간대 없는 LocalDateTime. 수집 일시 기록 이전에 등록된 이메일은 null
  createdAt: string | null
}

export interface DeleteRecruitEmailsResult {
  // 삭제하지 못한 ID. 비어 있으면 모두 삭제됐다.
  failedIds: number[]
}
