# THE 24TH ARCHIVE · PostgreSQL
```mermaid
erDiagram
 accounts ||--o| sync_checkpoints : resumes
 sync_checkpoints ||--o{ cursor_history : run_id
 accounts ||--o{ posts : publishes
 posts ||--o{ media_items : sequence_index
 media_items ||--o{ item_tags : hair_outfit_era
 posts ||--o{ chapters : start_ms
 posts ||--o| stage_cuts : angle
 stages ||--o{ stage_cuts : clock
 posts ||--o{ post_mentions : bilingual_hashtags
 members ||--o{ post_mentions : mentioned
 posts ||--o{ post_members : evidence
 members ||--o{ post_members : appears
 posts ||--o{ issues : audit
 posts ||--o{ jobs : repair
 members ||--o{ event_members : participates
 events ||--o{ event_members : includes
 events o|--o{ events : deadline_result
 members ||--o{ objekt_members : appears
 objekts ||--o{ objekt_members : includes
 users ||--o{ holdings : owns
 objekts ||--o{ holdings : edition
 users ||--o{ favorites : chooses
 members ||--o{ favorites : selected
 members o|--o{ user_log : preference
 users ||--o{ user_log : replay
 posts o|--o{ user_log : watched
 users ||--o{ user_marks : playlist
 posts ||--o{ user_marks : saved
```
행의 기준은 게시물과 0부터 세는 자식 순번이다. Instagram은 permalink의 shortcode를 기존 목록과 대조하고 숫자형 Graph ID를 별도로 유지한다. expected가 NULL인 캐러셀은 전수 확인 전이다. 커서 완료와 바이너리 백업 완료를 따로 센다. 계정별 활성 run_id의 커서 이력은 순환 검출에 쓴다. 사용자별 통계는 KST이며 인증은 기존 Supabase의 sub를 사용한다.


## 인덱스와 집계 기준

| 기준 | 구현 |
|---|---|
| 게시물 | posts의 platform, post_id 조합이 유일하다. Graph 숫자형 ID는 provider_id다. |
| 자식 항목 | media_items의 post, sequence_index 조합을 기본 키로 사용한다. child_id가 바뀌면 기존 파일을 덮어쓰지 않는다. |
| 원본 보관 | storage_url과 thumbnail_url에는 비공개 버킷의 객체 키를 저장한다. 임시 재생 주소는 요청할 때 발급한다. |
| 사용자 기록 | 사용자 UUID와 event_id를 함께 검사해 같은 요청을 여러 번 받아도 한 번만 집계한다. monthly 뷰는 KST로 묶는다. |
| 출연 기준 | post_members에는 출연 근거를 기록한다. post_mentions는 한글과 영문 해시태그 검색용이며 공동 출연으로 세지 않는다. |
| 일정 | events.parent_id로 응모 시작, 마감, 발표를 행사와 연결한다. clock이 없는 행은 종일 일정이다. |
| 점검 | coverage의 incomplete는 하위 수 미확인 또는 수 불일치인 게시물 수다. backed는 미리보기와 원본이 모두 준비된 개별 행 수다. |
| 처리 상태 | reference는 외부 참조, pending은 다운로드 대기, ready는 저장과 검증 완료, broken은 이상 발견, review는 수동 확인이다. |
