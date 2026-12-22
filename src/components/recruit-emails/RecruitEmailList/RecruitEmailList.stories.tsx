import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  RecruitEmailList,
  type RecruitEmailListStatus,
  type RecruitEmailRow,
} from './RecruitEmailList'

const ROWS: RecruitEmailRow[] = Array.from({ length: 12 }, (_, index) => ({
  id: 12 - index,
  no: 12 - index,
  email: `applicant${String(12 - index)}@gmail.com`,
  appliedAt: index === 11 ? '-' : '2026.11.14 11:36',
}))

function ControlledList({
  rows = ROWS,
  status = 'success',
  initialSelected = [],
  isRetrying = false,
}: {
  rows?: RecruitEmailRow[]
  status?: RecruitEmailListStatus
  initialSelected?: number[]
  isRetrying?: boolean
}) {
  const [selectedIds, setSelectedIds] = useState(new Set(initialSelected))
  return (
    <div className="bg-fill-netural w-[1220px] px-8 pb-15">
      {/* 실제 페이지의 PageHeader(84px) 자리. 이 아래에 상단 영역과 테이블 헤더가 고정된다. */}
      <div className="bg-fill-normal border-line-neutral sticky top-0 z-20 -mx-8 h-[84px] border-b" />
      <RecruitEmailList
        rows={rows}
        status={status}
        selectedIds={selectedIds}
        onToggle={(id) => {
          setSelectedIds((current) => {
            const next = new Set(current)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
          })
        }}
        onToggleAll={() => {
          setSelectedIds((current) =>
            current.size === rows.length ? new Set() : new Set(rows.map((row) => row.id)),
          )
        }}
        onCopy={() => {}}
        onDelete={() => {}}
        onRetry={() => {}}
        isRetrying={isRetrying}
      />
    </div>
  )
}

const meta = {
  title: 'recruit-emails/RecruitEmailList',
  component: ControlledList,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ControlledList>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const PartiallySelected: Story = { args: { initialSelected: [12, 11, 10] } }
export const AllSelected: Story = { args: { initialSelected: ROWS.map((row) => row.id) } }
export const Empty: Story = { args: { rows: [] } }
export const Loading: Story = { args: { rows: [], status: 'loading' } }
export const Error: Story = { args: { rows: [], status: 'error' } }
export const Retrying: Story = { args: { rows: [], status: 'error', isRetrying: true } }
