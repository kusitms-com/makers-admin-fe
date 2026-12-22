import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as client from '@api/client'
import { ApiError, apiRequest, apiRequestVoid } from '@api/client'
import type { RecruitEmailResponse } from '@api/recruit-emails/types'
import { useAuthStore } from '@hooks/auth/useAuth'
import { useToastStore } from '@hooks/common/useToast'
import { RecruitEmailsPage } from './RecruitEmailsPage'

// 요청 함수만 흉내 내고 api.ts(일부 실패·404 처리)는 실제 코드를 쓴다.
vi.mock('@api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof client>()),
  apiRequest: vi.fn(),
  apiRequestVoid: vi.fn(),
}))

const EMAILS: RecruitEmailResponse[] = [
  { id: 3, email: 'minseo.kim@gmail.com', createdAt: '2026-11-14T11:36:00' },
  { id: 2, email: 'jiho.park@naver.com', createdAt: '2026-11-13T21:02:00' },
  { id: 1, email: 'siwoo.ahn@naver.com', createdAt: null },
]
const [FIRST, SECOND, THIRD] = EMAILS

// 서버에 남아 있는 이메일. DELETE가 성공하면 여기서 빠진다.
let serverEmails: RecruitEmailResponse[] = []
const deleteErrors = new Map<number, Error>()

function loginAs(authority: 'MANAGER' | 'OWNER') {
  useAuthStore.setState({ session: { status: 'authenticated', accessToken: 'token', authority } })
}

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/recruit-email']}>
        <Routes>
          <Route path="/login" element={<p>로그인 화면</p>} />
          <Route path="/recruit-email" element={<RecruitEmailsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function rowCheckbox(email: string) {
  return screen.getByRole('checkbox', { name: `${email} 선택` })
}

function lastToast() {
  return useToastStore.getState().toasts.at(-1)
}

async function openDeleteDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: '삭제' }))
  return screen.findByRole('dialog')
}

beforeEach(() => {
  loginAs('OWNER')
  serverEmails = [...EMAILS]
  deleteErrors.clear()
  vi.mocked(apiRequest).mockImplementation(() => Promise.resolve([...serverEmails]))
  vi.mocked(apiRequestVoid).mockImplementation(({ path }) => {
    const id = Number(path.split('/').at(-1))
    const error = deleteErrors.get(id)
    if (error) return Promise.reject(error)
    serverEmails = serverEmails.filter((item) => item.id !== id)
    return Promise.resolve()
  })
})

afterEach(() => {
  localStorage.clear()
  useToastStore.setState({ toasts: [] })
  useAuthStore.setState({ session: { status: 'loading' } })
  vi.clearAllMocks()
  vi.restoreAllMocks()
})

describe('RecruitEmailsPage', () => {
  it('OWNER가 아니면 로그인 화면으로 보낸다', () => {
    loginAs('MANAGER')
    renderPage()

    expect(screen.getByText('로그인 화면')).toBeTruthy()
  })

  it('명단을 받아 최신 신청이 가장 큰 번호로 보여 주고 총 인원을 표시한다', async () => {
    renderPage()

    const firstRow = (await screen.findByText(FIRST.email)).closest('tr') as HTMLElement
    expect(apiRequest).toHaveBeenCalledWith({ method: 'GET', path: '/admin/emails' })
    expect(within(firstRow).getByText('3')).toBeTruthy()
    expect(within(firstRow).getByText('2026.11.14 11:36')).toBeTruthy()
    // 신청 일시가 없으면 '-'
    expect(
      within(screen.getByText(THIRD.email).closest('tr') as HTMLElement).getByText('-'),
    ).toBeTruthy()
    expect(screen.getByText('총 3명')).toBeTruthy()
  })

  it('신청자가 없으면(data 생략) 빈 안내를 보여 준다', async () => {
    vi.mocked(apiRequest).mockResolvedValue(undefined)
    renderPage()

    expect(await screen.findByText('알림을 신청한 사람이 없어요')).toBeTruthy()
    expect(screen.getByText('총 0명')).toBeTruthy()
  })

  it('조회에 실패하면 오류 화면을 보여 주고 다시 시도로 명단을 받는다', async () => {
    const user = userEvent.setup()
    vi.mocked(apiRequest).mockRejectedValueOnce(new ApiError(500, 500, '서버 오류'))
    renderPage()

    await user.click(await screen.findByRole('button', { name: '다시 시도' }))

    expect(await screen.findByText(FIRST.email)).toBeTruthy()
    expect(screen.queryByText('잠시 후 다시 시도해 주세요')).toBeNull()
  })

  it('헤더 체크박스는 일부 선택이면 중간 상태이고, 누르면 전체 선택·해제한다', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText(FIRST.email)
    const selectAll = screen.getByRole('checkbox', { name: '전체 선택' })

    await user.click(rowCheckbox(FIRST.email))
    expect(selectAll.getAttribute('aria-checked')).toBe('mixed')

    await user.click(selectAll)
    expect(screen.getByText('3명 선택')).toBeTruthy()

    await user.click(selectAll)
    expect(screen.getByText('0명 선택')).toBeTruthy()
  })

  it('선택한 이메일을 쉼표로 이어 복사하고 성공 토스트를 띄운다', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText(FIRST.email)

    await user.click(rowCheckbox(SECOND.email))
    await user.click(rowCheckbox(FIRST.email))
    await user.click(screen.getByRole('button', { name: '복사' }))

    expect(await navigator.clipboard.readText()).toBe(`${FIRST.email},${SECOND.email}`)
    expect(lastToast()).toMatchObject({ type: 'complete', message: '2명의 이메일을 복사했어요' })
  })

  it('복사에 실패하면 실패 토스트를 띄운다', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText(FIRST.email)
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
    await user.click(await screen.findByRole('checkbox', { name: `${FIRST.email} 선택` }))
    unmount()
    // 그 사이 다른 기기에서 삭제된 이메일
    const stored = JSON.parse(localStorage.getItem('recruit-email-selection') ?? '[]') as number[]
    localStorage.setItem('recruit-email-selection', JSON.stringify([...stored, 9999]))

    renderPage()
    await screen.findByText(FIRST.email)

    expect(rowCheckbox(FIRST.email).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText('1명 선택')).toBeTruthy()
  })

  it('삭제 모달에서 취소하면 요청 없이 선택을 유지한다', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText(FIRST.email)

    await user.click(rowCheckbox(FIRST.email))
    const dialog = await openDeleteDialog(user)
    expect(within(dialog).getByText('선택한 1명의 이메일을 삭제할까요?')).toBeTruthy()
    expect(within(dialog).getByText('삭제한 이메일은 복구할 수 없어요.')).toBeTruthy()
    await user.click(within(dialog).getByRole('button', { name: '취소' }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByText('1명 선택')).toBeTruthy()
    expect(apiRequestVoid).not.toHaveBeenCalled()
  })

  it('삭제하면 선택한 건마다 요청하고, 명단을 다시 받아 선택을 풀고 토스트를 띄운다', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText(FIRST.email)

    await user.click(rowCheckbox(FIRST.email))
    await user.click(rowCheckbox(SECOND.email))
    const dialog = await openDeleteDialog(user)
    await user.click(within(dialog).getByRole('button', { name: '삭제' }))

    await waitFor(() => {
      expect(screen.queryByText(FIRST.email)).toBeNull()
    })
    expect(apiRequestVoid).toHaveBeenCalledWith({ method: 'DELETE', path: '/admin/emails/3' })
    expect(apiRequestVoid).toHaveBeenCalledWith({ method: 'DELETE', path: '/admin/emails/2' })
    expect(screen.queryByText(SECOND.email)).toBeNull()
    expect(screen.getByText('총 1명')).toBeTruthy()
    expect(screen.getByText('0명 선택')).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(lastToast()).toMatchObject({ type: 'complete', message: '2명의 이메일을 삭제했어요' })
  })

  it('브라우저 저장이 막혀도 선택과 삭제는 그대로 동작한다', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError')
    })
    const user = userEvent.setup()
    renderPage()
    await screen.findByText(FIRST.email)

    await user.click(rowCheckbox(FIRST.email))
    expect(screen.getByText('1명 선택')).toBeTruthy()

    const dialog = await openDeleteDialog(user)
    await user.click(within(dialog).getByRole('button', { name: '삭제' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
    expect(screen.queryByText(FIRST.email)).toBeNull()
    expect(screen.getByText('0명 선택')).toBeTruthy()
    expect(lastToast()).toMatchObject({ type: 'complete', message: '1명의 이메일을 삭제했어요' })
  })

  it('삭제 뒤 명단을 다시 받지 못해도 지운 이메일은 목록에서 빠진다', async () => {
    const user = userEvent.setup()
    deleteErrors.set(SECOND.id, new ApiError(500, 500, '서버 오류'))
    renderPage()
    await screen.findByText(FIRST.email)
    vi.mocked(apiRequest).mockRejectedValue(new ApiError(500, 500, '서버 오류'))

    await user.click(rowCheckbox(FIRST.email))
    await user.click(rowCheckbox(SECOND.email))
    const dialog = await openDeleteDialog(user)
    await user.click(within(dialog).getByRole('button', { name: '삭제' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledTimes(2)
    })
    expect(screen.queryByText(FIRST.email)).toBeNull()
    expect(screen.getByText(SECOND.email)).toBeTruthy()
    expect(screen.getByText('총 2명')).toBeTruthy()
  })

  it('이미 다른 곳에서 지워진 이메일(404)은 삭제된 것으로 본다', async () => {
    const user = userEvent.setup()
    deleteErrors.set(FIRST.id, new ApiError(404, 404, '존재하지 않는 이메일입니다.'))
    renderPage()
    await screen.findByText(FIRST.email)

    await user.click(rowCheckbox(FIRST.email))
    const dialog = await openDeleteDialog(user)
    await user.click(within(dialog).getByRole('button', { name: '삭제' }))

    await waitFor(() => {
      expect(lastToast()).toMatchObject({ type: 'complete', message: '1명의 이메일을 삭제했어요' })
    })
    expect(screen.getByText('0명 선택')).toBeTruthy()
  })

  it('일부만 실패하면 지운 이메일은 빼고 실패한 이메일만 선택된 채로 남긴다', async () => {
    const user = userEvent.setup()
    deleteErrors.set(SECOND.id, new ApiError(500, 500, '서버 오류'))
    renderPage()
    await screen.findByText(FIRST.email)

    await user.click(rowCheckbox(FIRST.email))
    await user.click(rowCheckbox(SECOND.email))
    const dialog = await openDeleteDialog(user)
    await user.click(within(dialog).getByRole('button', { name: '삭제' }))

    await waitFor(() => {
      expect(screen.queryByText(FIRST.email)).toBeNull()
    })
    expect(rowCheckbox(SECOND.email).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText('1명 선택')).toBeTruthy()
    expect(screen.getByText('총 2명')).toBeTruthy()
    expect(lastToast()).toMatchObject({ type: 'warning', message: '잠시 후 다시 시도해 주세요' })
  })

  it('삭제 요청 중에는 모달의 버튼을 막고 닫지 않는다', async () => {
    const user = userEvent.setup()
    let finishDelete: () => void = () => {}
    vi.mocked(apiRequestVoid).mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finishDelete = resolve
        }),
    )
    renderPage()
    await screen.findByText(FIRST.email)

    await user.click(rowCheckbox(FIRST.email))
    const dialog = await openDeleteDialog(user)
    const confirmButton = within(dialog).getByRole('button', { name: '삭제' })
    await user.click(confirmButton)

    await waitFor(() => {
      expect(confirmButton.hasAttribute('disabled')).toBe(true)
    })
    expect(within(dialog).getByRole('button', { name: '취소' }).hasAttribute('disabled')).toBe(true)
    await user.keyboard('{Escape}')
    expect(screen.getByRole('dialog')).toBeTruthy()

    finishDelete()
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
  })
})
