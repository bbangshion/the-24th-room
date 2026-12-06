# THE 24TH ARCHIVE v5

정적 GitHub Pages에서 홀로그램 Objekt, 공동 기록 분석, 읽기 전용 컬렉션 공유, 앰비언트 플레이어를 제공합니다

## 아키텍처

```mermaid
flowchart TD
  DATA["정적 JSON과 내장 자료"] --> ANALYSIS["케미스트리 워커"]
  STORE["LocalStorage와 전시 소장첩"] --> SHARE["공유 압축·검증 워커"]
  ANALYSIS --> VIEW["기존 React 섹션"]
  SHARE --> VIEW
  VIEW --> DEVICE["Canvas, CSS, Web Audio"]
```

| 기능 | 연결 위치 | 실행 방식 |
| --- | --- | --- |
| 홀로그램 카드 | Objekt 도감·상세, DIGITAL ATELIER | 기존 20장 페이지네이션, 공유 IntersectionObserver와 RAF, CSS 변수 물리 보간 |
| 케미스트리 | WAV LAB → 케미스트리 | 해당 탭에서 Worker를 열고 데이터 스냅샷별 멤버 비트마스크 색인 구성 |
| 나만의 전시·컬렉션 공유 | MY WAV → 내 전시와 컬렉션 공유, THE 24TH ROOM | 불변 슬롯 사전, 희소 델타 또는 비트마스크, lz-string, 읽기 전용 뷰어 |
| 앰비언트 | 전 페이지 플로팅 위젯, 전시실 공간음 버튼 | 첫 재생 클릭으로 단일 AudioContext 생성, 24개 룸 톤과 Canvas 스펙트럼 |

### 카드와 렌더링

- 카드마다 React 상태로 포인터를 기록하지 않고, 화면에 들어온 카드의 CSS 변수에만 좌표와 회전각을 기록
- 포인터가 떠나면 스프링은 원점에서 정지하고, 화면 밖 카드와 동작 감소 설정은 스케줄러에서 해제
- 모바일 틸트는 **기기 기울기 켜기** 버튼에서 시작하며, iOS 계열의 센서 권한 요청은 해당 클릭에서 수행
- First·Special·Double·Premier별 호일 농도와 반사색 분리, 나머지 클래스는 기본 팔레트 적용
- 아틀리에의 PNG에는 선택한 호일의 정적인 프레임을 그려 CSS 레이어와 별개로 파일에 남김

### 케미스트리 집계

- 공동 디멘션 비율은 **두 멤버의 속한 디멘션 교집합 ÷ 합집합**
- SIGNAL은 공식 영상의 `members` 배열을 사용하며 미확인 `tagged` 배열은 집계에서 제외
- BADGE WAR는 회차별 배지 변화 또는 미션 그룹에 두 멤버가 기록된 경우에 집계
- 공동 활동은 KST 기준 현재까지의 확정된 주요 활동과 공개 타임라인에서 확인
- 하우스 공동 기록은 두 멤버가 확인된 관련 활동·영상에서 공개일을 표시
- 실제 첫 대면은 `content/inbox.json`에 두 멤버와 원문을 확인한 `type: "milestone"` 기록을 추가하고 `chemistryEvidence: "first-meeting"`을 지정하면 표시. 확인 자료가 없는 조합에는 날짜 대신 자료 미확인 상태를 표시
- PNG에 공동 디멘션 비율, 활동별 기록 수, 하우스·첫 대면 자료, 수신 범위를 고정 레이아웃으로 그려 저장

### 공유 형식

```text
로컬 컬렉션과 저장된 전시 순서
  → 고정 슬롯 ID 및 추가 ID 분리
  → 희소 델타 또는 조밀 비트마스크
  → 버전 헤더·형식 검증값
  → lz-string 및 Base64 URL 문자
  → #/my/shared?share=...
```

- 가변 도감 정렬과 공유 슬롯을 분리. `catalog-v1.json`의 기존 순서와 내용은 형식 1의 계약이며, 신규 카드는 리터럴 ID로 전달
- 보유 목록, 위시, 입덕일은 개별 선택. 원본 전시의 저장된 작품 순서와 2인 조합, 표지 스타일, 소개 문구, 선택 룸 톤 지원
- 주소 전체 4,000자를 넘는 스냅샷은 같은 읽기 전용 화면에서 열 수 있는 `.24wav.json` 공유 파일로 제공
- 검증은 별도 Worker에서 실행. 헤더, 길이, 슬롯, 날짜, 전시 순서, 체크섬을 확인하고 잘못된 입력은 별도의 오류 화면에서 처리
- 해시 쿼리는 GitHub Pages 서버 요청과 분리되며 수신자는 공유 사본을 읽음. 교환 후보는 상대 소장 ∩ 내 위시, 내 소장 ∩ 상대 위시

### 앰비언트와 접근성

- 원본 전시의 24개 합성 공간음을 하나의 디렉터에서 재사용하고, 룸 변경 시 나가는 소리와 들어오는 소리를 겹쳐 재생
- 오디오 시작은 사용자의 재생 동작에 연결하며, 전시실 버튼과 플로팅 위젯이 같은 재생 상태와 볼륨을 사용
- 새 룸을 연속으로 넘길 때 현재 보이스와 하나의 페이드아웃 테일만 유지
- 스펙트럼은 AnalyserNode의 주파수 샘플을 30fps 이하로 그리며 탭이 숨겨지면 오디오와 렌더링을 일시 정지
- 동작 감소 상태에서 틸트, LP 회전, 스펙트럼 애니메이션을 정지하고 버튼과 음량 조절은 사용 가능
- 모바일 하단 메뉴 위에 플로팅 위젯 배치. 표시 중인 소리·버튼 상태는 텍스트와 접근성 이름에도 반영

## 주요 소스

| 경로 | 역할 |
| --- | --- |
| `src/features/hologram/` | HolographicObjektCard, 공유 프레임 루프, 센서 권한, 클래스별 호일 |
| `src/features/chemistry/` | 공동 활동 집계, Worker, 멤버 선택, 타임라인, Canvas PNG |
| `src/features/share/` | 불변 ID 사전, 바이너리 코덱, URL Worker, 공유 화면 |
| `src/features/audio/` | 공용 플레이어, 룸 전환, Canvas 스펙트럼 |
| `museum/src/audio.js` | 원본 전시와 공용으로 쓰는 합성 룸 톤·페이드·정리 로직 |
| `src/i18n/v5-copy.json` | v5 화면 문구 KO·EN·JA |
| `tests/v5.test.mjs`, `tests/browser/v5.spec.ts` | 데이터, 읽기 전용 공유, 브라우저 동작 검증 |

## v4에서 설치

1. 기본 브랜치 상단에 `THE-24TH-ARCHIVE-v5.zip` 업로드
2. 기존 `.github/workflows/auto-sync.yml`에 배포용 `auto-sync-v5.yml` 내용을 적용
3. Actions의 **THE 24TH ARCHIVE · Sync and Publish**에서 v5 설치, 데이터 검증, Pages 배포 확인

설치 단계는 v4 기준 체크섬을 확인한 소스만 올리고, 기존 프로젝트 데이터와 커스텀 도메인 설정을 유지합니다. 변경이 겹친 파일은 경로를 Actions 로그에 표시합니다. 예약 동기화는 기존 6시간 주기를 사용합니다

ZIP의 `the-24th-room-platform/` 폴더가 로컬 프로젝트 루트입니다

```sh
npm ci
npm run verify
npm test
npm run build
npm --prefix museum run build
npm --prefix museum test
npx playwright install chromium
npm run test:browser
```

## 검증 기록

| 항목 | 결과 |
| --- | --- |
| 데이터·프로덕션 빌드 | 사진 1,661점 · Objekt 12,331점 · 영상 2,091개 · Gravity 132건 · Badge War 26편 보존, TypeScript와 Vite 빌드 통과 |
| Node 단위 검증 | 플랫폼 18건, 원본 전시 37건 통과 |
| Chromium 브라우저 | 데스크톱·Pixel 7 에뮬레이션에서 52건 통과, 데스크톱의 모바일 전용 검증 2건 제외 |
| 신규 흐름 | 포인터·모의 센서·동작 감소, 공동 기록 PNG, 공유 링크·파일·비교, 룸 전환 중 재생 및 스펙트럼 검증 |
| Pages 형식 경로 | 하위 경로에서 워커, 직접 공유 URL, 원본 전시에서 MY WAV로 돌아오는 링크 확인 |
| 초기 전송량 | 첫 HTML이 가리키는 JS·CSS의 gzip 합계 v4 169.5 KiB → v5 175.1 KiB. 홀로그램·분석·공유 모듈은 사용 경로에서 로드 |

기기별 자이로 권한 화면과 실제 프레임률은 실기기 검증 항목입니다. 배포 단계는 현재 GitHub 저장소에서 워크플로 실행 후 확인할 수 있습니다
