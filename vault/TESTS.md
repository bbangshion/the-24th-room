# WAV+ · 로컬 검증 기록

v15.0.0-rc.1 · 2026-12-28 KST

## 실행 결과

- Node 기존 테스트 92건, Vitest 22건, Python 통합 테스트 11건 통과
- 기존 콘텐츠 검증, TypeScript, Vite, 원본 전시관, WAV OS 빌드 통과
- API 빌드의 첫 요청 JS와 CSS 합계는 gzip 기준 184.54 KiB다. 사진, 폰트, 데이터와 나중에 여는 화면의 청크는 제외한다.
- PostgreSQL 16에 동일 배포 자료를 재적재해 고유 게시물과 개별 항목의 수가 유지됨을 확인했다.
- 브라우저 검사 시 외부 요청을 차단했다. 외부 사진 화질과 라이브 서비스의 임베드 성공률은 측정하지 않았다.

## Chromium 화면 검사

| 모드 | 너비 | 화면 수 | 가로 넘침 | 첫 피드 카드 | 클릭 전 플레이어 | 실패 |
|---|---:|---:|---:|---:|---:|---:|
| DB 연결 | 390 | 11 | 0 | 10 | 0 | 0 |
| DB 연결 | 1440 | 11 | 0 | 20 | 0 | 0 |
| 정적 | 390 | 11 | 0 | 10 | 0 | 0 |
| 정적 | 1440 | 11 | 0 | 20 | 0 | 0 |

프레임 높이는 920px로 고정했다. 실제 기기의 배터리 소모나 터치 지연, 영상 원본 네트워크 대역폭은 별도 점검이 필요하다.

## 합성 무음 영상과 모의 서비스

- 무음 MP4로 이미지 확대, 사진에서 영상으로 전환, 음소거·반복, 200ms 오프셋 전환, 두 영상 탐색 동기화, 1.25초 챕터 이동과 다음 영상 전환을 확인했다.
- 실제 PostgreSQL에 모의 공급자 응답과 가상 S3 버킷을 연결했다. 외부 계정과 운영 버킷에는 자료를 쓰지 않았다.

| 테스트 | 결과 |
|---|---|
| test_atomic_failure | 통과 |
| test_backup_and_repair | 통과 |
| test_bilingual_mentions_are_not_cast | 통과 |
| test_block_untrusted | 통과 |
| test_cursor | 통과 |
| test_cycle | 통과 |
| test_forbidden_then_refresh | 통과 |
| test_poster_similarity | 통과 |
| test_profile | 통과 |
| test_reconcile_after_late_permission | 통과 |
| test_youtube | 통과 |
