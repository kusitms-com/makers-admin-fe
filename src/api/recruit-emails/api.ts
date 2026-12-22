import { ApiError, apiRequest, apiRequestVoid } from '../client'
import type { DeleteRecruitEmailsResult, RecruitEmailResponse } from './types'

export async function getRecruitEmails(): Promise<RecruitEmailResponse[]> {
  // 0건이면 서버가 data 키를 생략한다(client.ts 참고).
  const data = await apiRequest<RecruitEmailResponse[] | undefined>({
    method: 'GET',
    path: '/admin/emails',
  })
  return data ?? []
}

export function deleteRecruitEmail(emailId: number): Promise<void> {
  return apiRequestVoid({ method: 'DELETE', path: `/admin/emails/${String(emailId)}` })
}

// 일괄 삭제 API가 없어 한 건씩 보낸다. 일부가 실패해도 나머지는 지우고, 실패한 ID를 돌려준다.
export async function deleteRecruitEmails(emailIds: number[]): Promise<DeleteRecruitEmailsResult> {
  const results = await Promise.allSettled(emailIds.map(deleteRecruitEmail))
  const failedIds = emailIds.filter((_, index) => {
    const result = results[index]
    // 404는 다른 곳에서 이미 지운 것이라 삭제된 것으로 본다.
    return (
      result.status === 'rejected' &&
      !(result.reason instanceof ApiError && result.reason.status === 404)
    )
  })
  return { failedIds }
}
