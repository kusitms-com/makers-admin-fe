// API 연결 전 화면 확인용 목 데이터. GET /admin/emails 응답(AdminEmailResponse)과 같은 모양이며 최신순이다.
export interface RecruitEmailMock {
  id: number
  email: string
  // 수집 일시 기록 이전에 등록된 이메일은 null
  createdAt: string | null
}

export const RECRUIT_EMAILS_MOCK: RecruitEmailMock[] = [
  { id: 14, email: 'minseo.kim@gmail.com', createdAt: '2026-11-14T11:36:00' },
  { id: 13, email: 'jiho.park@naver.com', createdAt: '2026-11-13T21:02:00' },
  { id: 12, email: 'seoyeon.lee@gmail.com', createdAt: '2026-11-13T09:15:00' },
  { id: 11, email: 'hyunwoo.choi@kakao.com', createdAt: '2026-11-12T18:44:00' },
  { id: 10, email: 'yuna.jung@gmail.com', createdAt: '2026-11-12T08:30:00' },
  { id: 9, email: 'doyoon.kang@naver.com', createdAt: '2026-11-11T23:59:00' },
  { id: 8, email: 'harin.yoon@gmail.com', createdAt: '2026-11-11T14:20:00' },
  { id: 7, email: 'jun.han@daum.net', createdAt: '2026-11-10T10:05:00' },
  { id: 6, email: 'sua.oh@gmail.com', createdAt: '2026-11-09T16:48:00' },
  { id: 5, email: 'taeyang.seo@naver.com', createdAt: '2026-11-09T07:12:00' },
  { id: 4, email: 'eunji.shin@gmail.com', createdAt: '2026-11-08T20:33:00' },
  { id: 3, email: 'minjun.kwon@kakao.com', createdAt: '2026-11-08T14:30:00' },
  { id: 2, email: 'chaewon.hwang@gmail.com', createdAt: null },
  { id: 1, email: 'siwoo.ahn@naver.com', createdAt: null },
]
