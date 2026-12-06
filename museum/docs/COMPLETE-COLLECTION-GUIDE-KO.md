# The Complete Collection 운영 가이드

## 휴대폰에서 GitHub Pages 갱신

1. 배포용 전체 파일 **the-24th-room-complete-collection.zip**을 다운로드합니다.
2. 휴대폰 파일 앱에서 파일명을 **the-24th-room.zip**으로 바꿉니다. 압축된 상태로 올립니다.
3. [기존 GitHub 저장소](https://github.com/bbangshion/the-24th-room)의 기본 브랜치 최상단에서 **Add file → Upload files**를 누르고 같은 위치에 커밋합니다. 화면에 버튼이 없다면 브라우저의 데스크톱 사이트 보기에서 엽니다.
4. [Actions](https://github.com/bbangshion/the-24th-room/actions)의 **Deploy THE 24TH ROOM from ZIP**에서 빌드와 배포가 모두 초록색인지 확인합니다.
5. [S21](https://bbangshion.github.io/the-24th-room/#/s21) → **작품 읽기 → 함께 듣기**를 엽니다. Polaroid, 내적 댄스, DNA 세 곡이 보이는지 확인합니다. [영상 예술관](https://bbangshion.github.io/the-24th-room/#/cinema)으로 이동하면 11월 뉴욕과 로스앤젤레스의 공식 영상도 볼 수 있습니다.

Actions가 초록색인 뒤 열린 탭을 새로고침하면 이전 캐시가 갱신됩니다. 같은 주소와 브라우저로 열면 지금까지의 관람 기록, 개인 전시와 소장첩을 이어서 볼 수 있습니다.

### 변경 파일만 적용

**the-24th-room-complete-collection-source-update.zip**은 직전 전체 **the-24th-room-living-museum.zip**을 풀어 둔 폴더에 사용합니다. 디렉터리 구조를 유지하고 동일한 이름의 파일을 덮어씁니다. 공개 저장소의 ZIP 배포에는 합쳐진 전체 소스가 필요하므로 위의 전체 ZIP이 간편합니다.

ZIP을 되돌리려면 이전 전체 ZIP을 같은 이름으로 다시 넣습니다. 관람 데이터는 기존 브라우저 키와 호환됩니다.

### 소스 빌드

Node.js 22 이상에서 패키지 설치 없이 실행합니다.

```sh
npm run verify:content
PAGES_BASE=/the-24th-room npm run build
npm test
PREVIEW_BASE=/the-24th-room npm run preview
```

저장소에 소스를 직접 풀어 두는 경우 `.github/workflows/verify-content.yml`은 PR이나 수동 실행에서 검증·빌드·테스트를 수행합니다. 기존 ZIP 방식에서도 빌드가 데이터 검증을 먼저 실행합니다. 별도의 토큰은 필요하지 않습니다.

## 유지할 기록

| 위치 | 정식 데이터 |
| --- | --- |
| `src/registry.js`, `src/exhibition/profiles/sXX.json` | 공식 활동명, 생년월일, 소개 영상의 한국 날짜, 별도 확인된 최초 발표 |
| `src/content/dimensions.json` | 한 곳에서 관리하는 디멘션·협업·프로젝트·투어 편성, 멤버, 발표/발매/공연 구분과 근거 |
| `src/content/albums/<id>.json` | 발매판 정보, 순서가 고정된 곡 ID, 표기, 재생 시간, 크레딧, 원출처 및 권리 상태 |
| `src/exhibition/collections/andless/rooms/sXX.json` | 해당 방의 3개 언어 인물 글, 출처, 짧은 인용과 선곡 ID |
| `src/exhibition/collections/andless/edition.json` | 공식 사진·영상·공연 자료 링크, 24개 도록 작품의 짧은 글 |
| `src/content/programme.json` | 상영작, 발매판을 인용하는 시간 전시, 현지·한국 날짜가 기록된 일정 |
| `src/exhibition/sources.json` | 인터뷰 출처와 전시에 걸린 사진의 촬영 맥락 |
| `src/portraits.json`, `public/portraits/` | 배포 가능한 실제 사진의 파일·원출처·저작자 |
| `docs/qa/complete-*` | 데이터 수량, 출처 장부, 변경 분류, 브라우저·검증 기록 |

새 발매판의 ID를 정하고 곡을 순서대로 작성합니다. 이미 공개한 곡 ID를 다른 노래에 재사용하지 않습니다. 새로운 판본은 고유한 발매판 ID를 받습니다. 한 배포판에 재수록된 같은 녹음은 출처가 명시할 때 재수록 관계를 적을 수 있습니다. 가창 `performers`, 창작 역할 `participations`, 음반의 `dimension`, 녹음 단위의 `dimension`은 각각 확인한 크레딧 범위를 기록합니다. 그룹 소속만 확인된 옛 음원에는 가창 멤버 배열이 비어 있을 수 있습니다.

방의 선곡에는 `track`과 `purpose`, 순서가 한국어·영어·일본어인 `note`를 넣습니다. 개별 가창 근거가 있는 선택은 `participation`, 참여 디멘션의 공식 발매는 `dimension`을 사용합니다. 나머지 종류는 공간 선곡, 최근 발매, 큐레이터 선곡입니다. 빌드가 이 ID를 실제 음반·곡·재생 시간·링크에 연결합니다. 전체 발매 데이터는 입구나 방에서 요청하지 않습니다.

## 발견에서 공개까지

1. [공식 YouTube](https://www.youtube.com/@triplescosmos), [일본 공식 디스코그래피](https://www.triples-official.jp/discography/), [Sony Music Japan 공지](https://www.sonymusic.co.jp/artist/tripleS/info/)와 레이블이 배포한 음원 서비스 원문에서 후보를 찾습니다. 공식 사진과 공연 변경은 COSMO 공식 게시물과 주최사의 최신 안내를 사용합니다.
2. 후보를 발매 날짜, 작품 제목, 멤버 및 출처 기준으로 대조합니다. 촬영·공연, 공지, 영상 업로드, 음원 발매가 각각 어떤 날짜인지 기록합니다.
3. 원문을 확인한 뒤 연결 가능한 공식 링크와 확인일을 기록하고 변경합니다. 사진 원본과 음원은 별도 사용권 확인이 필요합니다. 전시 글은 공식 발표가 아닌 해석일 때 문장으로 드러나게 씁니다.
4. `npm run verify:content`와 빌드·테스트를 실행합니다. 세 언어와 대표 모바일 폭에서 한 번 더 본 뒤 반영합니다.

YouTube의 공개 Atom을 조회하는 스크립트는 **검토 후보**만 출력합니다.

```sh
node scripts/review-video-candidates.mjs '2026-11-28T00:00:00+09:00'
node scripts/review-video-candidates.mjs '2026-11-28' ./saved-official-feed.xml
```

두 번째 형식은 받아 둔 공개 Atom 파일을 검토할 때 사용합니다. API 요청이나 파일 파싱 성공은 영상의 역할·문구·권리 확인을 대신하지 않습니다. 후보 명단은 기본적으로 `UNVERIFIED`에 머뭅니다. 피드 요청은 제공처 상태에 따라 실패할 수 있으므로 공식 채널에서 수동으로 확인할 수 있습니다. 예약된 자동 수집이나 자동 공개 동작은 설정하지 않았습니다. [YouTube 공식 피드 안내](https://developers.google.com/youtube/data/guides/push_notifications)
