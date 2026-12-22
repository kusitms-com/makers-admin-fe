# 어드민 모집 알림 이메일 API Reference

출처: 공개 백엔드 저장소 `kusitms-com/api.kusitms.com` main `6e91760`의 `AdminEmailController`, `AdminEmailResponse`, `Email` 엔티티 (2026-12-22 확인)

모집 알림 메일 화면(`/recruit-email`)의 신청 이메일 조회·삭제에 이 파일을 사용합니다.

## Endpoints

| Method | Path | Request | Response |
| --- | --- | --- | --- |
| `GET` | `/admin/emails` | 없음 | `BaseResponse<AdminEmailResponse[]>` |
| `DELETE` | `/admin/emails/{emailId}` | path: `emailId` | `BaseResponse<Void>` (data 없음) |
| `GET` | `/admin/emails/export` | 없음 | CSV 파일. 이번 화면 명세의 제외 범위라 쓰지 않음 |

## 권한

- 서버는 `hasRole('MANAGER')`이라 MANAGER와 OWNER 모두 호출할 수 있습니다.
- 화면 명세는 OWNER 전용이라 프론트에서 메뉴·라우트를 OWNER로 막습니다. MANAGER의 직접 호출까지 막으려면 백엔드 수정이 필요합니다.

## Response Fields

### `AdminEmailResponse`

| Field | Type | 비고 |
| --- | --- | --- |
| `id` | `number` | |
| `email` | `string` | 저장할 때 앞뒤 공백 제거·소문자로 정규화됨 |
| `createdAt` | `string \| null` | 시간대 없는 `LocalDateTime`(`2026-11-08T14:30:00`). 수집 일시 기록 이전에 등록된 이메일은 `null` |

## 구현 메모

- API 함수는 `src/api/recruit-emails/api.ts`, query key는 `['admin', 'recruit-emails']`입니다.
- 목록은 id 내림차순(최근 등록순)으로 옵니다. 페이지네이션은 없습니다.
- 0건이면 `data` 키가 생략될 수 있어 `data ?? []`로 받습니다.
- 일괄 삭제 API가 없어 선택한 건마다 DELETE를 보냅니다. 없는 ID는 404(`존재하지 않는 이메일입니다.`)이며, 이미 지워진 것이므로 삭제 성공으로 봅니다.
- 삭제 후 같은 이메일로 다시 신청할 수 있고, 그때는 새 ID가 붙습니다.
- `createdAt`의 시간대는 백엔드 설정(Heroku `TZ`)에 따라 다르며 저장소만으로는 확인할 수 없습니다. 회원 관리 화면과 같이 보정 없이 표시합니다.
