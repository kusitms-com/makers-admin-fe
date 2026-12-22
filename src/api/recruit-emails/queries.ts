import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useIsAuthenticated } from '@hooks/auth/useAuth'
import { deleteRecruitEmails, getRecruitEmails } from './api'

export const recruitEmailKeys = {
  all: ['admin', 'recruit-emails'] as const,
  list: () => [...recruitEmailKeys.all, 'list'] as const,
}

export function recruitEmailsQueryOptions() {
  return queryOptions({ queryKey: recruitEmailKeys.list(), queryFn: () => getRecruitEmails() })
}

export function useRecruitEmailsQuery() {
  return useQuery({ ...recruitEmailsQueryOptions(), enabled: useIsAuthenticated() })
}

export function useDeleteRecruitEmailsMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteRecruitEmails,
    // 다시 받기가 실패해도 지운 행이 남지 않도록 캐시에서 먼저 뺀다.
    onSuccess: ({ failedIds }, emailIds) => {
      const deletedIds = new Set(emailIds.filter((id) => !failedIds.includes(id)))
      queryClient.setQueryData(recruitEmailsQueryOptions().queryKey, (emails) =>
        emails?.filter((item) => !deletedIds.has(item.id)),
      )
    },
    // 일부만 지워져도 명단이 바뀌었으므로 결과와 상관없이 다시 받는다.
    onSettled: () => queryClient.invalidateQueries({ queryKey: recruitEmailKeys.all }),
  })
}
