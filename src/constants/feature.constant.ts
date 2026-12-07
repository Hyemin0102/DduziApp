// 앱 전역 기능 플래그. 완성됐지만 이번 배포에는 안 내보내는 기능을 숨길 때 사용.
// (주석처리/삭제 대신 플래그로 숨기면 계속 타입체크/린트 대상에 남아서 재오픈 시 안전함)

// 레이블리 도안 탐색 탭. 재오픈 시점 미정 — 다시 켤 땐 이 값만 true로.
export const PATTERN_SEARCH_TAB_ENABLED = false;

// 서랍장(실/바늘) 탭 + 프로젝트 상세 실/바늘 연결·게이지.
// prod DB/Edge Function 반영 완료(2026-11-30) — 끄면 탭과 프로젝트 상세 연결 UI가 같이 숨겨짐
export const DRAWER_TAB_ENABLED = true;
