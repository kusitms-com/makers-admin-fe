import { useState } from 'react'

// 복사 후 메일을 보내러 나갔다 와도(새로고침·재로그인 포함) 같은 브라우저에서는 체크가 남아 있어야 한다.
const STORAGE_KEY = 'recruit-email-selection'

function readStoredIds(): number[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((id): id is number => typeof id === 'number') : []
  } catch {
    return []
  }
}

// 저장된 체크 중 지금 명단에 있는 것만 선택으로 본다. 다른 곳에서 삭제된 이메일은 다시 체크하지 않는다.
export function useRecruitEmailSelection(ids: readonly number[]) {
  const [storedIds, setStoredIds] = useState(readStoredIds)
  const idSet = new Set(ids)
  const selectedIds = new Set(storedIds.filter((id) => idSet.has(id)))

  function save(next: ReadonlySet<number>) {
    const nextIds = [...next]
    setStoredIds(nextIds)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextIds))
    } catch {
      // 저장이 막혀도(용량 초과·시크릿 모드 등) 화면의 선택은 유지한다. 새로고침하면 체크만 사라진다.
    }
  }

  function toggle(id: number) {
    const next = new Set(selectedIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    save(next)
  }

  function toggleAll() {
    save(selectedIds.size === ids.length ? new Set() : new Set(ids))
  }

  // 선택이 자동으로 풀리는 건 삭제가 끝났을 때뿐이다.
  function unselect(removedIds: readonly number[]) {
    const next = new Set(selectedIds)
    removedIds.forEach((id) => next.delete(id))
    save(next)
  }

  return { selectedIds, toggle, toggleAll, unselect }
}
