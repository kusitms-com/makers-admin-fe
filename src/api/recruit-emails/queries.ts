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
    // 일부만 지워져도 명단이 바뀌었으므로 결과와 상관없이 다시 받는다.
    onSettled: () => queryClient.invalidateQueries({ queryKey: recruitEmailKeys.all }),
  })
}
