import { recruitEmailsQueryOptions } from '@api/recruit-emails/queries'
import { prefetchWhenAuthenticated } from '@/providers/queryClient'

export function clientLoader() {
  return prefetchWhenAuthenticated(recruitEmailsQueryOptions())
}

export { RecruitEmailsPage as default } from '@pages/recruit-emails/RecruitEmailsPage'
