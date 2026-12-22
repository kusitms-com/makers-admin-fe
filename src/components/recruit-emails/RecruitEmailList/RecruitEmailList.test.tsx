import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RecruitEmailList, type RecruitEmailListStatus } from './RecruitEmailList'

function renderList({
  status = 'success',
  isRetrying = false,
  onRetry = vi.fn(),
}: {
  status?: RecruitEmailListStatus
  isRetrying?: boolean
  onRetry?: () => void
}) {
  return render(
    <RecruitEmailList
      rows={[]}
      status={status}
      selectedIds={new Set()}
      onToggle={vi.fn()}
      onToggleAll={vi.fn()}
      onCopy={vi.fn()}
      onDelete={vi.fn()}
      onRetry={onRetry}
      isRetrying={isRetrying}
    />,
  )
}

describe('RecruitEmailList', () => {
  it('신청자가 없으면 안내 문구와 총 0명을 보여 주고 헤더 체크박스를 막는다', () => {
    renderList({})

    expect(screen.getByText('알림을 신청한 사람이 없어요')).toBeTruthy()
    expect(screen.getByText('총 0명')).toBeTruthy()
    expect(screen.getByText('0명 선택')).toBeTruthy()
    expect(screen.getByRole('checkbox', { name: '전체 선택' }).hasAttribute('data-disabled')).toBe(
      true,
    )
  })

  it('조회 오류면 선택 인원·총 인원을 숨기고 다시 시도를 부른다', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    renderList({ status: 'error', onRetry })

    expect(screen.getByText('잠시 후 다시 시도해 주세요')).toBeTruthy()
    expect(screen.queryByText(/명 선택/)).toBeNull()
    expect(screen.queryByText(/^총/)).toBeNull()
    expect(screen.getByRole('button', { name: '복사' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('button', { name: '삭제' }).hasAttribute('disabled')).toBe(true)

    await user.click(screen.getByRole('button', { name: '다시 시도' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('다시 시도 중에는 버튼을 막는다', () => {
    renderList({ status: 'error', isRetrying: true })

    expect(screen.getByRole('button', { name: '다시 시도' }).hasAttribute('disabled')).toBe(true)
  })
})
