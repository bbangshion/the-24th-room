# THE 24TH ARCHIVE v4.0

2026년 12월 6일 검증 · CREATED BY @bbangshion

## 데이터와 기존 기능

| 원본 스냅샷 | 수록량 |
| --- | ---: |
| 사진 | 1,661점 |
| Objekt | 12,331점 |
| 영상 | 2,091개 |
| 사진·Objekt·영상 합계 | 16,083건 |
| Gravity | 132건 |
| Badge War | 26편 |
| 일정·활동 | 132건 |
| 멤버 · 디멘션 | 24인 · 23개 |

요청서에 적힌 미디어 합계는 16,058건입니다. 제공된 v2 ZIP에서는 영상 2,091개를 포함한 16,083건을 확인해 모두 보존했습니다. `public/data/`의 JSON 5개와 `src/data/`의 내장 자료 2개, `museum/`의 원본 파일 434개, `scripts/sync-media.mjs`를 v2 ZIP과 바이트 단위로 대조했습니다. 마지막 동기화 시각은 v2 스냅샷의 2026년 12월 6일 11:04 KST를 표시합니다.

HOME, EXHIBITION, MEMBERS, WAV ARCHIVE, OBJEKT UNIVERSE, SIGNAL & MEDIA, WAV LAB, MY WAV에 기존 경로를 유지합니다. 원본 전시관의 브랜드는 THE 24TH ROOM입니다. 스무스 스크롤, 모션 줄이기, 모바일 하단 내비, 기존 스탬프와 컬렉션, 시청 및 최애 기록은 같은 경로와 저장 키를 사용합니다.

## 주요 코드

| 기능 | 경로 | 사용 방식 |
| --- | --- | --- |
| KO · EN · JA | `src/i18n/` | 공통 화면 문구, 24인 멤버명, Gravity·Badge War 편집 문구, RECAP을 실시간으로 전환하고 선택한 언어를 저장합니다. 외부 원문과 고유명은 확인 가능한 표기를 사용합니다 |
| 자연어 큐레이터 | `src/features/command/` | 헤더 검색 또는 `Ctrl+K` / `⌘K`로 엽니다. Web Worker가 제목, 멤버, 연도, 디멘션, 설명, 활동 유형을 점수화하고 근거가 붙은 결과에서 원래 기록으로 이동합니다 |
| COSMOS NETWORK VIEW | `src/features/cosmos/` | WAV LAB에서 멤버 24인과 디멘션 23개를 Canvas로 보고 드래그, 이동, 확대할 수 있습니다. 노드를 고르면 공통 디멘션, 멤버와 관련 활동이 표시됩니다 |
| DIGITAL ATELIER | `src/features/atelier/` | MY WAV에서 멤버, 닉네임, 문구, 날짜를 넣어 템플릿 4종을 미리 보고 각각 2400 × 3200 PNG로 저장합니다. 영수증에 소장·관람·시청 기록을 사용합니다 |
| 교차 통계 | `src/features/heatmap/` | WAV LAB에서 연도·디멘션·콘텐츠 유형과 멤버별 콘텐츠·Gravity 참여·배지 획득 지표를 9가지로 비교합니다. 출처에 연결 정보가 빠진 셀은 `–`로 표시합니다 |
| iCalendar | `src/features/archive/calendarExport.ts` | SCHEDULE에서 개별 일정, 선택 날짜, 이번 달을 `.ics`로 내보냅니다. 시각이 확인된 KST 일정은 UTC로 변환하고 날짜만 확정된 일정은 종일 일정으로 저장합니다 |
| 동기화 · 배포 | `.github/workflows/auto-sync.yml` | KST 03:17, 09:17, 15:17, 21:17에 예약 실행하고 `main`의 소스·데이터 변경과 수동 실행도 처리합니다 |

자연어 검색은 언어별 표현과 기존 메타데이터를 해석하는 브라우저 검색입니다. 외부 AI 서비스 키 없이 작동합니다. 데이터 연결이 끊기면 내장 자료를 사용합니다. iCalendar 출력은 RFC 5545의 날짜, 이벤트 ID와 UTF-8 줄 접기 형식을 적용합니다. [RFC 5545](https://www.rfc-editor.org/rfc/rfc5545)

## 검증 결과

| 확인 항목 | 결과 |
| --- | --- |
| 데이터 검증 | 24/24 멤버의 프로필·디멘션·사진·영상 연결과 보존된 스냅샷 건수 통과 |
| 타이프 체크 · 배포 빌드 | Node.js 24.22.3에서 통과, 원본 전시 24실 포함 |
| Node 단위 테스트 | 플랫폼 13개, 원본 전시 37개 통과 |
| 브라우저 E2E | Chromium 데스크톱·Pixel 7 에뮬레이션에서 42개 통과, 실패 0개. 모바일 전용 항목 2개는 데스크톱에서 제외 |
| GitHub Pages 하위 경로 | `/the-24th-room/`에서 일본어 글꼴, 검색 워커, S20 직접 이동, Atelier Canvas, PWA 등록, 원본 전시 진입 통과 |
| ZIP 업그레이드 | v1·v2 설치본에서 소스 교체, 기존 데이터 보존, 충돌 파일 적용 중단, 재실행을 재현 |

KO·EN·JA 전환과 새로고침 후 언어·최애 저장, 자연어 예제 3종의 실제 기록 이동, Canvas의 멤버 노드 선택과 확대·드래그, 4종 PNG 파일의 크기, 9개 히트맵 조합, `.ics`의 시각 변환과 종일 일정을 브라우저에서 확인했습니다. 기존 Gravity·Badge War·관람권·월드컵·JSON 복원·이미지 폴백과 320px 모바일 레이아웃도 테스트에 포함됩니다.

GitHub Actions의 예약 실행과 실제 Pages 배포는 저장소에 적용한 뒤 이루어집니다. 위 결과는 로컬 배포 빌드 및 브라우저 검증입니다.

## 적용

v2 플랫폼 소스가 저장소 루트에 설치되어 있다면 ZIP을 `main` 최상단에 올린 뒤, 같이 제공된 `auto-sync-v4.yml` 내용을 기존 `.github/workflows/auto-sync.yml`에 반영합니다. Actions의 **THE 24TH ARCHIVE · Sync and Publish** 실행에서 빌드와 배포 결과를 확인할 수 있습니다. 기존 브랜치에서 손본 경로가 v4와 충돌하면 변경 적용을 멈추고 Actions 로그에 경로를 표시합니다.

ZIP을 직접 풀어 사용하면 `the-24th-room-platform/`이 프로젝트 루트입니다.

```bash
npm ci
npm run verify
npm test
npm --prefix museum test
npm run build
npx playwright install chromium
npm run test:browser
```
