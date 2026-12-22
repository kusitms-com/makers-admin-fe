import { useState } from 'react'
import { Navigate } from 'react-router'
import dayjs from 'dayjs'
import { useDeleteRecruitEmailsMutation, useRecruitEmailsQuery } from '@api/recruit-emails/queries'
import { AlertModal, Button, PageHeader } from '@/components/common'
import {
  RecruitEmailList,
  type RecruitEmailListStatus,
  type RecruitEmailRow,
} from '@/components/recruit-emails'
import { useAuthStore } from '@hooks/auth/useAuth'
import { useToast } from '@hooks/common/useToast'
import { useRecruitEmailSelection } from '@hooks/recruit-emails/useRecruitEmailSelection'

export const RecruitEmailsPage = () => {
  const isOwner = useAuthStore(
    (state) => state.session.status === 'authenticated' && state.session.authority === 'OWNER',
  )
  const addToast = useToast()
  const emailsQuery = useRecruitEmailsQuery()
  const deleteMutation = useDeleteRecruitEmailsMutation()
  const emails = emailsQuery.data ?? []
  const selection = useRecruitEmailSelection(emails.map((item) => item.id))
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  // 모달이 닫히는 동안 제목 숫자가 바뀌지 않도록 열 때의 인원을 둔다.
  const [deleteCount, setDeleteCount] = useState(0)

  // 회장단(OWNER) 전용 화면이다.
  if (!isOwner) return <Navigate to="/login" replace />

  const rows: RecruitEmailRow[] = emails.map((item, index) => ({
    id: item.id,
    no: emails.length - index,
    email: item.email,
    appliedAt: item.createdAt ? dayjs(item.createdAt).format('YYYY.MM.DD HH:mm') : '-',
  }))
  // 이미 받은 명단이 있으면 다시 받다 실패해도 명단을 계속 보여 준다.
  const status: RecruitEmailListStatus = emailsQuery.data
    ? 'success'
    : emailsQuery.isError
      ? 'error'
      : 'loading'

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
    const targetIds = [...selection.selectedIds]
    deleteMutation.mutate(targetIds, {
      onSuccess: ({ failedIds }) => {
        // 지운 것만 선택을 풀고, 실패한 이메일은 다시 시도할 수 있게 선택된 채로 둔다.
        selection.unselect(targetIds.filter((id) => !failedIds.includes(id)))
        setIsDeleteOpen(false)
        if (failedIds.length > 0) {
          addToast({ type: 'warning', message: '잠시 후 다시 시도해 주세요' })
          return
        }
        addToast({
          type: 'complete',
          message: `${String(targetIds.length)}명의 이메일을 삭제했어요`,
        })
      },
    })
  }

  return (
    <div className="flex min-h-screen min-w-0 flex-col">
      <PageHeader title="모집 알림 메일" className="sticky top-0 z-20" />
      <div className="flex min-w-0 flex-1 flex-col px-8 pb-15">
        <RecruitEmailList
          rows={rows}
          status={status}
          selectedIds={selection.selectedIds}
          onToggle={selection.toggle}
          onToggleAll={selection.toggleAll}
          onCopy={() => {
            void handleCopy()
          }}
          onDelete={() => {
            setDeleteCount(selection.selectedIds.size)
            setIsDeleteOpen(true)
          }}
          onRetry={() => {
            void emailsQuery.refetch()
          }}
          isRetrying={emailsQuery.isFetching}
        />
      </div>

      <AlertModal
        open={isDeleteOpen}
        title={`선택한 ${String(deleteCount)}명의 이메일을 삭제할까요?`}
        description="삭제한 이메일은 복구할 수 없어요."
        onOpenChange={(open) => {
          // 삭제 요청 중에는 닫지 않는다.
          if (!deleteMutation.isPending) setIsDeleteOpen(open)
        }}
        dismissOnBackdrop
      >
        <Button
          variant="outlined"
          size="l"
          className="flex-1 justify-center"
          disabled={deleteMutation.isPending}
          onClick={() => {
            setIsDeleteOpen(false)
          }}
        >
          취소
        </Button>
        <Button
          variant="error"
          size="l"
          className="bg-fill-destructive text-status-negative flex-1 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={deleteMutation.isPending}
          onClick={handleDelete}
        >
          삭제
        </Button>
      </AlertModal>
    </div>
  )
}

export default RecruitEmailsPage
