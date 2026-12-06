# THE 24TH ROOM

tripleS 24인의 독립 전시관, WAV ARCHIVE, YEONJI · HAYEON · SHION · CHAEWON ARCHIVE를 한곳에서 사용하는 통합 팬 플랫폼입니다. 원본 전시판을 별도 경로에서 열 수 있고 전시 스탬프는 같은 도메인에서 이어집니다.

CREATED BY @bbangshion

[버전 2.0 변경 사항과 검증 결과](./V2-VERIFICATION.md)

## 프로젝트 구조

| 경로 | 내용 |
| --- | --- |
| `src/features/` | Home, Exhibition, Members, WAV Archive, Objekt, Media, WAV Lab, My WAV |
| `src/app/`, `src/components/` | 내비게이션, KST 날짜 계산, 개인 기록·백업, 공통 UI |
| `src/data/` | `DataSyncService`, Web Worker, 검증 함수, 내장 기본 자료 |
| `museum/` | 첨부본의 전시 소스, 24개 작품, 초상, 특별전, 오리지널 Objekt 컬렉션 |
| `public/data/` | `archive.json`, `videos.json`, `latest.json`, `gravity.json`, `badge-war.json` 배포 스냅샷 |
| `public/media/` | 원본 표지 사진의 반응형 WebP와 출처가 있는 썸네일 |
| `content/` | 멤버 컬러, 편집 기록, 신규 JSON 입력, 원본 경로, 링크 검사 상태 |
| `scripts/` | 데이터 반입·정규화·검증·이미지 최적화, 전시와 PWA 빌드 |
| `.github/workflows/auto-sync.yml` | 6시간 주기와 `main` 커밋을 처리하는 동기화·Pages 배포 |
| `tests/` | 스냅샷·날짜·월드컵 테스트와 데스크톱·모바일 브라우저 검증 |

## 통합된 기능

| 화면 | 기능 |
| --- | --- |
| Home | 최근 활동과 새 사진·영상, 다음 발매와 멤버 기념일 D-DAY, ON THIS DAY, 8개 서비스 이동 |
| Exhibition | 방 24개의 평면도와 초상 목록, 원본 작품 조작, 공간음, 스와이프·무작위·이어보기, 스탬프, 고유 번호와 PNG 관람권 |
| Members | 24인 프로필, 연대기, 활동기별 사진·영상, Objekt, 디스코그래피, DNA. 기존 개인 아카이브 4인은 멤버 명단에서 바로 열 수 있습니다 |
| WAV Archive | 멤버·디멘션·활동기·연도 검색, Gravity 회차·후보·COMO·연결 자료, KST 캘린더, 음반·곡 검색, 출처 |
| Objekt | 시즌·클래스·멤버 복수 필터, 앞뒷면, 소장과 위시, 수집률, 24인 토너먼트 |
| Signal & Media | SIGNAL, 무대, 직캠, 공식 영상, YouTube RSS, 배지전쟁 시즌과 외전, 시청 체크와 보관함 |
| WAV Lab | 디멘션 참여, 연도별 앨범·음원, 사진·Objekt·영상 수, Gravity 참여와 배지 보유량, 실데이터 퀴즈 |
| My WAV | 최애 복수 저장, 입덕일, 연도별 PNG RECAP, 관람권, JSON 합치기·교체 복원 |

## 휴대폰에서 v2 설치

현재 기본 브랜치에 v1의 `package.json`이 있는 저장소에서는 압축을 푸는 과정 없이 아래 순서로 적용합니다

1. `THE-24TH-ROOM-v2.zip`을 `main`의 최상단에 업로드하고 커밋
2. 기존 `.github/workflows/auto-sync.yml`의 내용을 새 파일과 교체하고 커밋
3. Actions의 **THE 24TH ROOM · Sync and Publish** 실행을 열어 빌드 및 배포 결과 확인

워크플로우는 ZIP의 체크섬 목록으로 변경된 소스를 검증한 뒤 적용합니다. v1 설치 뒤 직접 수정한 파일과 겹치는 내용이 있으면 파일 경로를 표시하고 작업을 멈춥니다. 직접 덮어쓰는 경우 ZIP 안의 프로젝트 폴더 내용을 작업 브랜치의 저장소 루트에 올리면 됩니다

## 데이터 기준

2026년 12월 6일 판은 첨부 전시판과 공개 GitHub 원본을 사용합니다. 통합 수는 해당 항목의 고유 ID를 기준으로 집계합니다. 첨부 전시판의 Objekt 12,095점 컬렉션은 `/museum/` 경로에서도 사용할 수 있습니다. 통합 도감에서는 최신 공개 카탈로그의 별도 집계가 표시됩니다.

- 멤버 사진은 촬영일 대신 아카이브에 있는 공개일을 사용합니다. 연도만 확인되는 자료에는 연도만 표시합니다. 멤버 아카이브의 출처 기반 자료에는 원문 링크를 둡니다.
- 개인 영상 검색에서 기본으로 제공하는 멤버 태그는 공식 메타데이터, 편집 검토, 제목에 나온 이름을 기준으로 합니다. 기존 사이트가 멤버를 태그했으나 출연을 확인하지 못한 영상은 별도 체크박스로 열 수 있습니다.
- Aura의 `Dream Drip`은 2026년 12월 11일 18:00 KST, `LOVE&POP pt.3`은 2027년 1월 27일 발표 일정으로 수록했습니다. D-DAY는 KST 날짜가 바뀌면 다시 계산합니다. 해외 공연 날짜에는 현지 날짜를 표시합니다.
- 레코드마다 출처를 표시합니다. 미디어 제공자가 원문을 내리거나 임베드를 제한하면 항목은 원문 링크와 색상 폴백으로 남을 수 있습니다.

| 주요 원본 | 위치 |
| --- | --- |
| WAV 아카이브 데이터 | [GitHub](https://github.com/bbangshion/wav-archive) |
| 멤버 자료 | [연지](https://github.com/bbangshion/yeonji-archive) · [하연](https://github.com/bbangshion/hayeon-archive) · [시온](https://github.com/bbangshion/shion-archive) · [채원](https://github.com/bbangshion/chaewon-archive) |
| 공식 프로필·사진 | [tripleS Japan](https://www.triples-official.jp/profile/) · [Sony Music Japan](https://www.sonymusic.co.jp/artist/tripleS/info/) |
| 공식 영상 | [tripleS 공식 YouTube](https://www.youtube.com/channel/UCJnL-TBcsYrF2SLs7tmiC8Q) |
| 2026년 12월 및 2027년 발매 | [Aura 공지](https://x.com/triplescosmos/status/2128504541385515336) · [KBS WORLD](https://world.kbs.co.kr/service/contents_view.htm?board_seq=473236&lang=e&menu_cate=enternews) · [일본 정규 1집](https://www.sonymusic.co.jp/artist/tripleS/info/588155) |
| ANDLESS 일정 | [서울 공식 예매](https://www.ticketlink.co.kr/help/notice/65655) · [북미 공식 예매](https://hellolive.tv/detail/1490) · [일본 공연 발표](https://www.sonymusic.co.jp/artist/tripleS/info/585588) |

## 자동 동기화

1. GitHub Actions는 매일 KST 03:17, 09:17, 15:17, 21:17에 예약 실행됩니다. `main`에 새 JSON이나 코드가 올라오거나 `Run workflow`를 실행해도 동작합니다. 서비스 상태에 따라 시작 시각이 늦어질 수 있습니다.
2. `sync-media.mjs`가 YouTube 공식 Atom, WAV SIGNAL·일정 스냅샷, 공개 Objekt 카탈로그, 4인 GitHub 자료, tripleS Japan 프로필, Sony Music Japan 새 공지를 읽습니다. YouTube RSS의 짧은 보관 범위는 WAV의 SIGNAL 기록으로 보완합니다. Apollo의 공개 COSMO 투표와 1theK Originals의 배지전쟁 본편도 확인합니다.
3. GitHub에 새 자료를 직접 추가할 때는 `content/inbox.json`을 편집합니다. 영상은 YouTube ID, Objekt는 슬러그, 사진은 콘텐츠 해시 또는 원문 URL, 일정은 ID와 날짜·제목으로 합칩니다. 운영 원본 `public/data/`도 빌드 전에 검증합니다. 잘못된 스키마나 빈 도감은 발행을 중단하고 이전 배포를 보존합니다.
4. 새 사진, 최근 영상, 일정 링크를 우선 검사합니다. 이전 항목도 실행마다 범위를 돌려 검사합니다. 일시 오류는 유지하고 반복된 404·410은 누락 상태로 표시합니다. 원본이 있는 이미지에만 384px 및 960px WebP를 생성합니다. 외부 카탈로그가 제공하는 썸네일은 그대로 연결합니다.
5. 검증된 스냅샷으로 정적 사이트를 빌드합니다. 같은 워크플로에서 스냅샷을 보관한 뒤 Pages에 배포하므로 GitHub 토큰으로 만든 커밋이 별도 워크플로를 시작하는 동작에 의존하지 않습니다.

`content/inbox.json`의 빈 목록은 운영자가 승인한 사진·영상·일정·Gravity 자료를 추가하는 입력 영역입니다. 실제로 표시할 데이터는 `public/data/`와 기본 자료에 들어 있습니다. 항목 교정 시 동일 ID를 쓰면 다음 합치기에서 편집 입력의 우선순위가 높습니다.

| 배열 | 주요 필드 |
| --- | --- |
| `photos` | `id`, `title`, `date`, `source`, `image`, `members`, 선택 `era`, `dimension`, `credit`, `optimize` |
| `videos` | `id`는 11자 YouTube ID, `title`, `date`, `members`, `official`, `kind`는 `signal`, `stage`, `fancam`, `official`, `fan` 중 하나 |
| `events` | `id`, `title`, `date`, `source`, `type`, `status`, 선택 `time`은 KST `HH:mm`, `countdown`, `dimension`, `members` |
| `gravity` | `id`, `title`, `date`는 `YYYY-MM`, `type`은 `grand` 또는 `event`, `topic`, `candidates`, `result`, `source` |

자동 출처는 확인 가능한 공개 페이지에 한정됩니다. COSMO 앱 전용 공지와 공개 피드에 없는 SNS 게시물은 검증된 원문 링크와 함께 입력 영역으로 추가할 수 있습니다. 원본 외부 아카이브에 새 자료가 올라오면 다음 동기화에서 읽습니다. 확인되지 않은 활동일·출연과 비공개 영상은 피드에서 추정하지 않습니다.

## 실행과 배포

Node.js 22.12 이상 또는 GitHub Actions와 동일한 Node.js 24를 사용하세요.

```bash
npm ci
npm run verify
npm test
npm run build
npm run preview
```

미리보기는 기본 `http://localhost:4173`에서 열립니다. 배포된 전시판과 루트 PWA는 `npm run build` 결과에 포함됩니다. React 작업에는 `npm run dev`를 사용하고, 원본 전시까지 볼 때는 빌드 후 `preview`를 사용합니다. 실데이터 수신 검증은 `npm run sync -- --audit-limit=180`으로 실행합니다.

GitHub에 소스를 추가할 때 프로젝트의 `package.json`, `src/`, `public/`, `.github/`가 같은 저장소 루트에 있도록 둡니다. 기존 `deploy-from-zip.yml`과 이번 워크플로를 같은 Pages 사이트에 함께 연결하면 오래된 ZIP 배포가 새 배포를 덮을 수 있으므로 기존 워크플로를 비활성화한 뒤 `Settings → Pages → Source → GitHub Actions`를 선택합니다. 조직 정책에서 `GITHUB_TOKEN`에 쓰기 권한을 부여하지 않는 저장소는 스냅샷 커밋 작업이 권한 오류로 멈춥니다. 공개 원본 수집에는 별도 YouTube 또는 COSMO 키가 필요하지 않습니다.

검증 명령은 다음과 같습니다.

```bash
npm run verify
npm test
npm --prefix museum test
npx playwright install chromium
npm run test:browser
```

## 성능과 저장

- 첫 홈은 가벼운 `latest.json`만 확인합니다. 전체 도감과 영상 JSON은 필요한 화면에서 Web Worker로 불러옵니다. 메인 스레드를 사용하는 구형 브라우저에서도 내장 자료와 전체 JSON을 사용할 수 있습니다.
- 썸네일과 표지는 화면 근처에서만 요청합니다. 결과 목록을 페이지로 나누고, 영상은 사용자가 재생을 눌렀을 때 iframe을 만듭니다. 방의 캔버스는 화면 밖 또는 백그라운드에서 동작을 멈춥니다.
- PWA 캐시는 빌드별 앱 파일만 유지합니다. `/data/`는 네트워크를 다시 확인합니다. 내려받은 패키지의 기본 자료로 연결 실패를 처리하고, 온라인 상태에서 한 번 받은 피드는 앱이 열린 동안 유지합니다.
- 개인 기록은 현재 브라우저에 보관합니다. 기존 전시판과 새 사이트는 같은 도메인에서 방 관람 기록을 공유합니다. 다른 출처나 기기로 옮길 때는 MY WAV JSON을 사용합니다.

## 2026-12-06 빌드 검증

통합 스냅샷은 사진 기록 1,661점, Objekt 12,331점, 영상 2,066개 중 SIGNAL 1,048개, 날짜가 있는 활동 132건, Gravity 16건을 포함합니다. 예약 일정과 연간 반복 생일·멤버 공개 기념일은 캘린더에서 함께 찾을 수 있습니다.

- 배포 빌드와 스냅샷 검증, 통합 단위 테스트 8개, 원본 전시판 테스트 37개를 통과했습니다.
- 데스크톱·모바일 Chromium에서 12개 시나리오를 확인했습니다. 검색, Gravity, 캘린더, 관람권, 미디어 저장, 백업 복원, 월드컵의 23개 선택을 포함합니다.
- `/the-24th-room/` 하위 경로에서 PWA 등록, 원본 전시 진입, 캐시 앱 셸과 오프라인 기본 자료 표시를 확인했습니다. 이 테스트는 로컬 서버에서 진행했습니다.
- 실제 공개 소스를 읽는 동기화가 완료됐습니다. GitHub Pages 배포와 예약 실행은 저장소에 워크플로를 추가한 뒤 확인할 항목입니다.
