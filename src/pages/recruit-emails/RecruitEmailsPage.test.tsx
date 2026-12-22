import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthStore } from '@hooks/auth/useAuth'
import { useToastStore } from '@hooks/common/useToast'
import { RecruitEmailsPage } from './RecruitEmailsPage'
import { RECRUIT_EMAILS_MOCK } from './RecruitEmailsPage.mock'

const TOTAL = RECRUIT_EMAILS_MOCK.length
const [FIRST, SECOND] = RECRUIT_EMAILS_MOCK

function loginAs(authority: 'MANAGER' | 'OWNER') {
  useAuthStore.setState({ session: { status: 'authenticated', accessToken: 'token', authority } })
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/recruit-email']}>
      <Routes>
        <Route path="/login" element={<p>로그인 화면</p>} />
        <Route path="/recruit-email" element={<RecruitEmailsPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

function rowCheckbox(email: string) {
  return screen.getByRole('checkbox', { name: `${email} 선택` })
}

function lastToast() {
  return useToastStore.getState().toasts.at(-1)
}

beforeEach(() => {
  loginAs('OWNER')
})

afterEach(() => {
  localStorage.clear()
  useToastStore.setState({ toasts: [] })
  useAuthStore.setState({ session: { status: 'loading' } })
  vi.restoreAllMocks()
})

describe('RecruitEmailsPage', () => {
  it('OWNER가 아니면 로그인 화면으로 보낸다', () => {
    loginAs('MANAGER')
    renderPage()

    expect(screen.getByText('로그인 화면')).toBeTruthy()
  })

  it('최신 신청이 가장 큰 번호로 전체 명단과 총 인원을 보여 준다', () => {
    renderPage()

    const firstRow = rowCheckbox(FIRST.email).closest('tr') as HTMLElement
    expect(within(firstRow).getByText(String(TOTAL))).toBeTruthy()
    expect(within(firstRow).getByText('2026.11.14 11:36')).toBeTruthy()
    expect(screen.getByText(`총 ${String(TOTAL)}명`)).toBeTruthy()
    expect(screen.getAllByText('-').length).toBeGreaterThan(0)
  })

  it('선택이 없으면 복사·삭제가 비활성이고, 선택하면 활성이 된다', async () => {
    const user = userEvent.setup()
    renderPage()

    expect(screen.getByText('0명 선택')).toBeTruthy()
    expect(screen.getByRole('button', { name: '복사' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('button', { name: '삭제' }).hasAttribute('disabled')).toBe(true)

    await user.click(rowCheckbox(FIRST.email))

    expect(screen.getByText('1명 선택')).toBeTruthy()
    expect(screen.getByRole('button', { name: '복사' }).hasAttribute('disabled')).toBe(false)
    expect(screen.getByRole('button', { name: '삭제' }).hasAttribute('disabled')).toBe(false)
  })

  it('헤더 체크박스는 일부 선택이면 중간 상태이고, 누르면 전체 선택·해제한다', async () => {
    const user = userEvent.setup()
    renderPage()
    const selectAll = screen.getByRole('checkbox', { name: '전체 선택' })

    await user.click(rowCheckbox(FIRST.email))
    expect(selectAll.getAttribute('aria-checked')).toBe('mixed')

    await user.click(selectAll)
    expect(screen.getByText(`${String(TOTAL)}명 선택`)).toBeTruthy()

    await user.click(selectAll)
    expect(screen.getByText('0명 선택')).toBeTruthy()
  })

  it('선택한 이메일을 쉼표로 이어 복사하고 성공 토스트를 띄운다', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(rowCheckbox(SECOND.email))
    await user.click(rowCheckbox(FIRST.email))
    await user.click(screen.getByRole('button', { name: '복사' }))

    expect(await navigator.clipboard.readText()).toBe(`${FIRST.email},${SECOND.email}`)
    expect(lastToast()).toMatchObject({ type: 'complete', message: '2명의 이메일을 복사했어요' })
  })

  it('복사에 실패하면 실패 토스트를 띄운다', async () => {
    const user = userEvent.setup()
    renderPage()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))

    await user.click(rowCheckbox(FIRST.email))
    await user.click(screen.getByRole('button', { name: '복사' }))

    expect(lastToast()).toMatchObject({
      type: 'warning',
      message: '복사하지 못했어요. 다시 시도해 주세요',
    })
  })

  it('다시 들어와도 이전 체크가 남고, 명단에 없는 이메일은 체크하지 않는다', async () => {
    const user = userEvent.setup()
    const { unmount } = renderPage()
    await user.click(rowCheckbox(FIRST.email))
    unmount()
    // 다른 기기에서 이미 삭제된 이메일
    localStorage.setItem(
      'recruit-email-selection',
      JSON.stringify([
        ...(JSON.parse(localStorage.getItem('recruit-email-selection') ?? '[]') as number[]),
        9999,
      ]),
    )

    renderPage()

    expect(rowCheckbox(FIRST.email).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText('1명 선택')).toBeTruthy()
  })

  it('삭제 모달에서 취소하면 선택을 유지한다', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(rowCheckbox(FIRST.email))
    await user.click(screen.getByRole('button', { name: '삭제' }))
    const dialog = await screen.findByRole('dialog', { name: '선택한 1명의 이메일을 삭제할까요?' })
    expect(within(dialog).getByText('삭제한 이메일은 복구할 수 없어요.')).toBeTruthy()
    await user.click(within(dialog).getByRole('button', { name: '취소' }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByText('1명 선택')).toBeTruthy()
  })

  it('삭제하면 명단·총 인원에서 빼고 선택을 풀고 토스트를 띄운다', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(rowCheckbox(FIRST.email))
    await user.click(rowCheckbox(SECOND.email))
    await user.click(screen.getByRole('button', { name: '삭제' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: '삭제' }))

    expect(screen.queryByText(FIRST.email)).toBeNull()
    expect(screen.queryByText(SECOND.email)).toBeNull()
    expect(screen.getByText(`총 ${String(TOTAL - 2)}명`)).toBeTruthy()
    expect(screen.getByText('0명 선택')).toBeTruthy()
    expect(lastToast()).toMatchObject({ type: 'complete', message: '2명의 이메일을 삭제했어요' })
  })

  it('브라우저 저장이 막혀도 선택과 삭제는 그대로 동작한다', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError')
    })
    const user = userEvent.setup()
    renderPage()

    await user.click(rowCheckbox(FIRST.email))
    expect(screen.getByText('1명 선택')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: '삭제' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: '삭제' }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.queryByText(FIRST.email)).toBeNull()
    expect(screen.getByText('0명 선택')).toBeTruthy()
    expect(lastToast()).toMatchObject({ type: 'complete', message: '1명의 이메일을 삭제했어요' })
  })
})
