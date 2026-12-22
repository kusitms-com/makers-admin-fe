import { Checkbox } from '@base-ui/react/checkbox'
import CheckIcon from '@/assets/icons/generated/CheckIcon'
import MinusIcon from '@/assets/icons/generated/MinusIcon'
import { LoadingState } from '@components/common/LoadingState'
import { tv } from '@lib/tv'
import { cn } from '@lib/utils'

export interface RecruitEmailRow {
  id: number
  // 신청 순번. 최신 신청이 가장 큰 번호다.
  no: number
  email: string
  // `YYYY.MM.DD HH:mm`, 신청 일시가 없으면 '-'
  appliedAt: string
}

export type RecruitEmailListStatus = 'loading' | 'error' | 'success'

const actionButtonVariants = tv({
  base: 'text-label-14m flex items-center justify-center rounded-lg border px-4 py-2 transition-colors',
  variants: {
    action: {
      copy: 'bg-fill-normal border-fill-alternative text-label-netural hover:bg-fill-strong active:bg-fill-strong',
      delete:
        'bg-fill-normal border-status-negative text-status-negative hover:bg-status-negative hover:text-static-white active:bg-status-negative active:text-static-white',
    },
    disabled: {
      true: 'bg-fill-alternative border-fill-alternative text-label-14sb text-label-assitive hover:bg-fill-alternative hover:text-label-assitive cursor-not-allowed',
      false: 'cursor-pointer',
    },
  },
})

const checkboxClassName =
  'border-line-normal bg-fill-normal data-checked:bg-brand-primary data-checked:border-brand-primary data-indeterminate:bg-brand-primary data-indeterminate:border-brand-primary text-static-white flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border-[1.5px] data-disabled:cursor-not-allowed'

interface RecruitEmailListProps {
  rows: RecruitEmailRow[]
  status: RecruitEmailListStatus
  selectedIds: ReadonlySet<number>
  onToggle: (id: number) => void
  onToggleAll: () => void
  onCopy: () => void
  onDelete: () => void
  onRetry: () => void
  isRetrying?: boolean
  className?: string
}

export function RecruitEmailList({
  rows,
  status,
  selectedIds,
  onToggle,
  onToggleAll,
  onCopy,
  onDelete,
  onRetry,
  isRetrying = false,
  className,
}: RecruitEmailListProps) {
  const isReady = status === 'success'
  const selectedCount = selectedIds.size
  const hasSelection = isReady && selectedCount > 0
  const allSelected = rows.length > 0 && selectedCount === rows.length

  return (
    <section className={cn('flex flex-col', className)} aria-label="신청자 명단">
      {/* 페이지 헤더(84px) 바로 아래에 붙는다. 배경을 칠해 아래로 지나가는 행을 가린다. */}
      <div className="bg-fill-netural sticky top-[84px] z-10 flex h-[78px] items-end justify-between pb-3">
        <h2 className="text-body-18sb text-label-normal">신청자 명단</h2>
        <div className="flex items-center gap-2">
          {status !== 'error' && (
            <p className="text-label-14sb text-label-alternative" aria-live="polite">
              {selectedCount}명 선택
            </p>
          )}
          <button
            type="button"
            disabled={!hasSelection}
            onClick={onCopy}
            className={actionButtonVariants({ action: 'copy', disabled: !hasSelection })}
          >
            복사
          </button>
          <button
            type="button"
            disabled={!hasSelection}
            onClick={onDelete}
            className={actionButtonVariants({ action: 'delete', disabled: !hasSelection })}
          >
            삭제
          </button>
        </div>
      </div>

      <div className="bg-fill-normal border-line-alternative overflow-clip rounded-2xl border">
        <table className="w-full table-fixed">
          <colgroup>
            <col className="w-14" />
            <col className="w-20" />
            <col className="w-[480px]" />
            <col />
          </colgroup>
          {/* 상단 영역(84 + 78px) 아래에 고정한다. */}
          <thead className="bg-fill-netural sticky top-[162px] z-10">
            <tr className="[&>th]:text-label-13sb [&>th]:text-label-alternative h-12 text-left">
              <th className="px-[18px]">
                <Checkbox.Root
                  aria-label="전체 선택"
                  checked={allSelected}
                  indeterminate={selectedCount > 0 && !allSelected}
                  disabled={!isReady || rows.length === 0}
                  onCheckedChange={onToggleAll}
                  className={checkboxClassName}
                >
                  <Checkbox.Indicator
                    render={(props, state) => (
                      <span {...props}>
                        {state.indeterminate ? (
                          <MinusIcon className="size-[18px]" aria-hidden="true" />
                        ) : (
                          <CheckIcon className="size-[18px]" aria-hidden="true" />
                        )}
                      </span>
                    )}
                  />
                </Checkbox.Root>
              </th>
              <th className="px-[18px]">No.</th>
              <th className="pl-3">이메일</th>
              <th className="px-[18px]">신청 일시</th>
            </tr>
          </thead>
          <tbody className="text-label-14m text-label-normal">
            {status === 'success' &&
              rows.map((row) => (
                <tr key={row.id} className="h-16">
                  <td className="px-[18px]">
                    <Checkbox.Root
                      aria-label={`${row.email} 선택`}
                      checked={selectedIds.has(row.id)}
                      onCheckedChange={() => {
                        onToggle(row.id)
                      }}
                      className={checkboxClassName}
                    >
                      <Checkbox.Indicator>
                        <CheckIcon className="size-[18px]" aria-hidden="true" />
                      </Checkbox.Indicator>
                    </Checkbox.Root>
                  </td>
                  <td className="px-[18px]">{row.no}</td>
                  <td className="truncate pl-3">{row.email}</td>
                  <td className="px-[18px]">{row.appliedAt}</td>
                </tr>
              ))}
            {status !== 'success' || rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="h-64">
                  {status === 'loading' && <LoadingState />}
                  {status === 'success' && (
                    <p className="text-body-16r text-label-alternative text-center">
                      알림을 신청한 사람이 없어요
                    </p>
                  )}
                  {status === 'error' && (
                    <div className="flex flex-col items-center gap-3">
                      <p className="text-body-16r text-label-alternative">
                        잠시 후 다시 시도해 주세요
                      </p>
                      <button
                        type="button"
                        disabled={isRetrying}
                        onClick={onRetry}
                        className={actionButtonVariants({ action: 'copy', disabled: isRetrying })}
                      >
                        다시 시도
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
        {status !== 'error' && (
          <p className="text-label-14m text-label-alternative flex h-14 items-center justify-end px-6">
            총 {rows.length}명
          </p>
        )}
      </div>
    </section>
  )
}
