# THE 24TH ROOM v2 검증 기록

2026년 12월 6일 KST · CREATED BY @bbangshion

## 추가 및 변경된 구조

| 파일 | 역할 |
| --- | --- |
| `src/features/gravity/Gravity.tsx` | 연도·유형·멤버 필터, 회차별 COMO와 후보, 상세 모달, 관련 자료 이동 |
| `src/features/badgewar/BadgeWar.tsx` | 시즌과 외전, 공식 본편, 회차별 획득·이동 배지, 생존 흐름, 결과, 시청 상태 |
| `src/data/competitions.ts` · `CompetitionFeeds.ts` | 두 피드 스키마와 집계, 브라우저 검증, 기본 자료 복구, 주기적 갱신 |
| `content/competitions/*.json` | 원문을 대조한 편집 데이터와 내장 자료 |
| `public/data/gravity.json` · `badge-war.json` | 배포용 경량 JSON |
| `public/data/latest.json` | 기존 구조에 UTC `syncedAt`, S01–S24 연결 검사 결과 `coverage` 추가 |
| `src/app/useScrollReveal.ts` · `src/components/PlatformStatus.tsx` | 화면 진입 모션, 스크롤 진행률, 하단 메뉴, 실제 동기화 시각 |
| `scripts/lib/gravity-source.mjs` · `competitions.mjs` · `coverage.mjs` | COSMO 공개 기록과 공식 RSS 편입, 원본·참조 검증, 알려진 프로필 자료로 연결 복구 |
| `scripts/sync-media.mjs` · `.github/workflows/auto-sync.yml` | 미디어와 활동 수집, 링크 검수, 빌드와 Pages 배포 |
| `tests/competitions.test.mjs` · `tests/browser/competitions.spec.ts` | 데이터 계약, 연결 복구, 라우팅, 시청 저장, 모바일과 모션 검증 |

## 데이터 범위

- Gravity 132건과 세부 투표 147개. 총 COMO가 확인된 세부 투표는 146개이며, 2026년 10월 타이베이 앙코르 투표는 후보만 공개 기록에서 확인
- 공개 기록은 2022년 9월 첫 Grand Gravity부터 2026년 11월 27일 밴쿠버 앙코르까지 수록. `Special`은 방송·캠페인 등에 적용한 아카이브 분류이며 원래 COSMO 유형은 `publishedCategory`에 기록
- 배지전쟁 시즌 1~4 본편 16편, WHO’S MVP 2편, 프롤로그·코멘터리·비하인드 8편. 공식 영상 링크와 설명은 각 회차 카드에서 확인
- 누적 배지는 4개 시즌의 최종 게임 배지 합계. 기본 지급분과 게임 정산을 포함하며 베네핏과 외전 수치는 제외. 시즌 우승은 방송에서 정해진 결과를 사용
- 24명 모두 프로필, 디멘션, 사진과 영상이 연결됨. 외부 링크는 순환 검수하며 응답을 확인하지 못한 링크와 오류가 반복된 링크를 구분
- 출처는 [Apollo의 COSMO 공개 기록](https://apollo.cafe/gravity), [첫 Grand Gravity 대조 자료](https://kprofiles.com/list-of-triples-gravities/), [시즌 1 한국 공개일](https://world.kbs.co.kr/service/contents_view.htm?board_seq=447440&lang=k&menu_cate=enternews), [1theK Originals](https://www.youtube.com/channel/UCqq-ovGE01ErlXakPihhKDA), [WAV ARCHIVE](https://github.com/bbangshion/wav-archive). 시즌별 배지 표와 생존 흐름 대조 자료는 시즌 화면 및 JSON에 기록

## 실행 결과

| 항목 | 결과 |
| --- | --- |
| 실데이터 동기화 | `2026.12.06 11:04 KST`. Apollo 공개 인덱스, 1theK Originals RSS, tripleS 공식 RSS, WAV 자료, 공식 프로필과 Sony 공지 등을 수신 |
| 자료 합계 | 사진 1,661점 · Objekt 12,331점 · 영상 2,091개 · SIGNAL 1,048개 · 날짜가 있는 기록 132건 |
| 멤버 연결 검증 | 24인 전원 프로필·디멘션·사진·영상 연결 누락 0건 |
| 외부 링크 표본 | 80개 검사, 응답 확인 보류 18개, 반복 실패 기준으로 분류된 링크 0개 |
| 정적 빌드 | Node 24 · TypeScript 검사 · React/Vite 빌드 · 원본 전시 24실 빌드 통과 |
| Node 테스트 | 13개 통과 |
| Playwright 브라우저 | Chromium 데스크톱과 Pixel 7 모바일 에뮬레이션에서 27개 통과. 터치 전용 케이스는 모바일에서 실행 |
| 주요 흐름 | Gravity 상세 모달, 디멘션·음반·SIGNAL 왕복, 배지전쟁 공식 링크와 시청 복원, 두 통계 그래프, KST 날짜 경계, 이미지·피드 장애 폴백, 빈 검색, 스크롤 진행률, 모션 감소 |
| 기존 기능 | 전시 스와이프·스탬프·PNG 입장권, 멤버 검색·캘린더, Objekt 소장·월드컵, RECAP·JSON 복원, 퀴즈 회귀 검증 |
| 프로젝트 하위 경로 | `/the-24th-room/` 아래 Gravity·배지전쟁 피드, PWA 등록, 기존 S20 전시 경로 확인 |
| GitHub ZIP 설치 재현 | v1 사본에 변경 파일 36개 적용, 재실행 건너뛰기, 기존 스냅샷 보존, 겹치는 파일 감지 통과 |
| 배포 | GitHub Pages 적용용 ZIP과 워크플로우를 제공. 공개 저장소의 설치 및 배포 실행은 미적용 |

## 휴대폰에서 적용

1. 저장소 `main`의 최상단에 `THE-24TH-ROOM-v2.zip`을 올린 뒤 커밋
2. 기존 `.github/workflows/auto-sync.yml`을 함께 제공한 `auto-sync.yml`의 내용으로 교체하고 커밋
3. Actions에서 **THE 24TH ROOM · Sync and Publish**의 최신 실행을 열어 완료 여부 확인

ZIP과 워크플로우가 준비되면 실행이 자동으로 시작됩니다. 설치된 소스와 대조한 체크섬으로 v2 변경 파일을 적용한 뒤 데이터 검증, 빌드와 배포를 진행합니다. 이후 새 자료나 소스 변경이 들어오면 같은 파이프라인을 사용하며 예약 실행은 KST 03:17, 09:17, 15:17, 21:17입니다

## 로컬에서 다시 확인

```sh
npm ci
npm run verify
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

실데이터 갱신은 `npm run sync -- --audit-limit=180`으로 실행합니다
