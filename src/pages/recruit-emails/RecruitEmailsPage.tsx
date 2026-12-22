import { useState } from 'react'
import { Navigate } from 'react-router'
import dayjs from 'dayjs'
import { AlertModal, Button, PageHeader } from '@/components/common'
import { RecruitEmailList, type RecruitEmailRow } from '@/components/recruit-emails'
import { useAuthStore } from '@hooks/auth/useAuth'
import { useToast } from '@hooks/common/useToast'
import { useRecruitEmailSelection } from '@hooks/recruit-emails/useRecruitEmailSelection'
import { RECRUIT_EMAILS_MOCK } from './RecruitEmailsPage.mock'

export const RecruitEmailsPage = () => {
  const isOwner = useAuthStore(
    (state) => state.session.status === 'authenticated' && state.session.authority === 'OWNER',
  )
  const addToast = useToast()
  // ponytail: API 연결 전 목 데이터. 조회·삭제 API 연결 이슈에서 query·mutation으로 바꾼다.
  const [emails, setEmails] = useState(RECRUIT_EMAILS_MOCK)
  const selection = useRecruitEmailSelection(emails.map((item) => item.id))
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  // 회장단(OWNER) 전용 화면이다.
  if (!isOwner) return <Navigate to="/login" replace />

  const rows: RecruitEmailRow[] = emails.map((item, index) => ({
    id: item.id,
    no: emails.length - index,
    email: item.email,
    appliedAt: item.createdAt ? dayjs(item.createdAt).format('YYYY.MM.DD HH:mm') : '-',
  }))
  const selectedCount = selection.selectedIds.size

  async function handleCopy() {
    const selectedEmails = rows
      .filter((row) => selection.selectedIds.has(row.id))
      .map((row) => row.email)
    try {
      await navigator.clipboard.writeText(selectedEmails.join(','))
      addToast({
        type: 'complete',
        message: `${String(selectedEmails.length)}명의 이메일을 복사했어요`,
      })
    } catch {
      addToast({ type: 'warning', message: '복사하지 못했어요. 다시 시도해 주세요' })
    }
  }

  function handleDelete() {
    const deletedIds = [...selection.selectedIds]
    setEmails((current) => current.filter((item) => !deletedIds.includes(item.id)))
    selection.unselect(deletedIds)
    setIsDeleteOpen(false)
    addToast({ type: 'complete', message: `${String(deletedIds.length)}명의 이메일을 삭제했어요` })
  }

  return (
    <div className="flex min-h-screen min-w-0 flex-col">
      <PageHeader title="모집 알림 메일" className="sticky top-0 z-20" />
      <div className="flex min-w-0 flex-1 flex-col px-8 pb-15">
        <RecruitEmailList
          rows={rows}
          status="success"
          selectedIds={selection.selectedIds}
          onToggle={selection.toggle}
          onToggleAll={selection.toggleAll}
          onCopy={() => {
            void handleCopy()
          }}
          onDelete={() => {
            setIsDeleteOpen(true)
          }}
          onRetry={() => {}}
        />
      </div>

      <AlertModal
        open={isDeleteOpen}
        title={`선택한 ${String(selectedCount)}명의 이메일을 삭제할까요?`}
        description="삭제한 이메일은 복구할 수 없어요."
        onOpenChange={setIsDeleteOpen}
        dismissOnBackdrop
      >
        <Button
          variant="outlined"
          size="l"
          className="flex-1 justify-center"
          onClick={() => {
            setIsDeleteOpen(false)
          }}
        >
          취소
        </Button>
        <Button
          variant="error"
          size="l"
          className="bg-fill-destructive text-status-negative flex-1"
          onClick={handleDelete}
        >
          삭제
        </Button>
      </AlertModal>
    </div>
  )
}

export default RecruitEmailsPage
