# THE 24TH ARCHIVE v7.0

## 화면에 들어가는 기능

| 위치 | 기능 |
| --- | --- |
| HOME · SIGNAL & MEDIA | @triplescosmos 게시물, 한국 시간 게시일·최근 반영 시각, 문구 검색, 사진·릴스·캐러셀, 고해상도 보기, 원문 링크 |
| WAV ARCHIVE → 활동기 다시 보기 | Beyond Beauty, ASSEMBLE24, ANDLESS 서울의 기록 36건, 장면·멤버 검색, 관련 Gravity·음반·일정·공식 영상 이동 |
| ANDLESS → 회차 비교 | 서울 DAY 1·2 공식 공연 공지와 각각의 앙코르 투표 기록 |
| HOME → 입덕 가이드 | 멤버, 음악, 디멘션에서 출발하는 세 가지 관람 경로 |
| MY WAV | 마지막으로 열어본 활동기, 완료 표시, 이어 보기, 기존 형식의 JSON 백업과 복원 |

시즌별 화면에서 투표·공연·영상의 날짜를 항목별로 표시합니다. 영상의 출연 멤버와 유닛은 확인된 자료만 연결합니다. 타임코드가 확인되지 않은 SIGNAL은 원문 전체를 열고, 독립 영상으로 공개된 장면은 처음부터 재생합니다. 서울 회차 비교는 수록된 앙코르 투표와 공식 공지를 사용합니다.

## GitHub Pages 배포

1. GitHub 저장소 `main` 루트에 `THE-24TH-ARCHIVE-v7.zip`을 올리고 커밋합니다.
2. 현재 활성 워크플로 `.github/workflows/auto-sync-v6.yml`의 내용을 동봉된 동명의 파일로 교체하고 커밋합니다. Actions에 `THE 24TH ARCHIVE · v7 Sync and Publish`가 표시됩니다.
3. 새 실행의 `prepare-and-build`와 `deploy`가 성공하면 사이트의 WAV ARCHIVE와 SIGNAL & MEDIA에서 새 탭을 확인할 수 있습니다.

업그레이드 매니페스트가 v6 기준 해시와 v7 파일 해시를 검사합니다. 커스텀 도메인용 CNAME, 사이트 인증이 들어간 index, 동기화 중인 기존 카탈로그는 저장소의 현재 파일을 기준으로 합니다. V4·V5·V5.1 워크플로가 별도로 활성화된 저장소에서는 그 실행이 별도로 표시될 수 있습니다.

## 공식 인스타그램 연결

기본 배포에는 기존 아카이브에서 출처가 확인된 @triplescosmos 게시물 두 건과 원문 링크가 표시됩니다. Meta Business Discovery가 연결되면 최근 공개 사진·릴스·캐러셀 최대 24건의 사진 URL, 문구, 게시일, 원본 링크를 갱신합니다. Meta가 영상이나 이미지 URL을 제공하지 않는 게시물은 공식 원문 링크로 연결합니다. Meta가 제공한 썸네일을 목록에서 우선 쓰고, 별도 썸네일이 없으면 보이는 카드에 한해 제공 이미지를 로드합니다. 캐러셀의 다른 사진과 Instagram 원문 임베드는 열 때 요청합니다.

1. Meta의 Instagram API with Facebook Login에서 본인이 관리하는 Instagram 프로페셔널 계정과 연결된 Facebook 페이지 및 앱을 사용합니다. 계정 토큰에 Business Discovery를 실행할 권한이 있어야 합니다.
2. GitHub 저장소에서 **Settings → Secrets and variables → Actions**를 엽니다.
3. **Variables**에 소유 계정의 숫자 Instagram User ID를 `ARCHIVE_IG_USER_ID`로 등록합니다. 조회 대상 `triplescosmos`의 숫자 ID를 입력하는 항목이 아닙니다.
4. **Secrets**에 해당 계정의 유효한 Meta 액세스 토큰을 `ARCHIVE_IG_TOKEN`으로 등록합니다. Graph 버전은 기본 v27.0이며 앱에서 다른 지원 버전을 지정할 때만 `ARCHIVE_IG_GRAPH_VERSION`을 Variable로 설정합니다.
5. 새 v7 워크플로를 수동 실행합니다. Actions의 **Refresh the official Instagram snapshot** 단계와 사이트의 **최근 반영** 시각으로 확인합니다.

설정이 유효하면 GitHub Actions가 매시 08분·23분·38분·53분에 Instagram을 확인합니다. 새 게시물, 문구 수정, 갱신이 필요한 미디어 URL이 있을 때만 사이트를 다시 배포합니다. GitHub 예약 실행과 Pages에 반영되기까지 걸리는 시간은 달라질 수 있습니다. 기존 영상·사진 동기화는 별도의 6시간 예약을 따릅니다.

API 실패, 만료 또는 잘못된 응답이 발생하면 마지막으로 검증된 데이터를 그대로 표시합니다. 주소창과 배포 파일에 Meta 토큰을 넣지 않으며, GitHub Actions의 인스타그램 조회 단계에만 Secret을 전달합니다. 게시물의 원본 문구는 피드에 보관하고, 사이트 표시에는 기존 문장부호·장식 문자 규칙을 적용합니다.

- [Meta Instagram API with Facebook Login](https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api)
- [Meta IG User와 Business Discovery](https://developers.facebook.com/docs/graph-api/reference/shadow-ig-user/)
- [GitHub 예약 실행](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)

## 로컬 검증

| 항목 | 결과 |
| --- | --- |
| 기준 카탈로그 · 2026.12.07 | 사진 1,661점 · Objekt 12,331점 · 영상 2,093개 · Gravity 132건 · Badge War 영상 26개 |
| 새 콘텐츠 | 활동기 3개 · 연결된 기록 36건 · 출처 확인된 Instagram 게시물 2건 |
| 초기 HTML의 JS·CSS | 179.92 KiB gzip · 185 KiB 예산 통과 |
| 출고 검사 | v6 기준 해시 대조 · 중복 설치 방지 · 충돌 감지 · 데이터·CNAME 보존 |


```sh
npm ci
npm run verify
npm test
npm run build
node scripts/verify-v6-build.mjs
npm --prefix museum test
npx playwright install --with-deps chromium webkit
ARCHIVE_TEST_WEBKIT=1 npm run test:browser
```

기존 24인 전시와 각인·공간음·컬렉션 공유·가상 디멘션·교환표·모션 포토카드까지 함께 검사합니다. 이번 v7 테스트는 초기 요청에서 새 엔진과 피드가 빠지는지, 새 게시물·캡션이 반영되는지, 캐러셀 원본과 임베드가 필요한 시점에만 요청되는지, 활동기 진행이 저장되고 회차가 분리되는지 확인합니다. 실제 Meta 계정으로 첫 가져오기는 해당 설정을 등록한 뒤 확인할 수 있습니다.
