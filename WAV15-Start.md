# THE 24TH ARCHIVE · v15.0.0-rc.1

FROM A WAV  
한 명의 WAV가 만든 비공식 팬사이트 · CREATED BY @bbangshion

## 1. PostgreSQL 16과 기존 기록

[ERD](vault/00-ERD.md) · [설치 SQL](vault/01-schema.sql) · [원본 대조 워커](vault/app/sync.py) · [파일 보관과 복구](vault/app/worker.py) · [API](vault/app/api.py) · [React 화면](src/features/vault/Vault.tsx)

v14.5.0 소스를 바탕으로 React 19, TypeScript, Vite, TanStack Virtual을 유지·확장했다. PostgreSQL의 전용 `wav15` 스키마에 정규화한 데이터와 작업 큐를 둔다. 기존 계정 테이블은 변경하지 않는다. 백엔드는 Python 3.12, FastAPI, psycopg, boto3, Pillow, ImageHash와 FFmpeg를 사용한다.

| 대조 항목 | 동봉한 배포 자료를 로컬 DB에 넣은 결과 |
|---|---:|
| 고유 게시물 | 35,779 |
| 개별 항목 및 임베드 | 35,901 |
| 사진 기록 | 21,000 |
| YouTube 영상 ID | 10,664 |
| Instagram 게시물 / 등록된 하위 항목 | 4,115 / 4,237 |
| Objekt 종류 | 12,470 |
| 방송 무대 / 연결된 영상 | 167 / 796 |
| 행사·활동·응모 구간의 시작·마감 등 일정 행 | 411 |
| 한글·영문 이름이 함께 태그된 Instagram 게시물 | 3,294 |
| 이번 작업 중 운영 저장소에 백업한 파일 | 0 |

Instagram 월별 27개 파일과 최근 목록은 4,141행이다. 같은 shortcode를 한 번만 세면 4,115건이며 동봉본의 날짜 범위는 2024-10-24부터 2026-12-26까지다. 계정 개설일과 최초 게시일은 아직 확인할 수 없다. 전체 장수가 미확인인 캐러셀 2,091건과 미디어 행이 없는 단일 영상 3건을 합쳐 **2,094개 게시물**이 대조 대상이다. 빈 캐러셀 1건은 이미 앞의 2,091건에 포함된다. 누락 파일 총수는 API 또는 정식 내보내기와 대조해야 확정된다.

동봉 자료에서 원본 경로가 빈 개별 행은 Instagram 1,304개, 사진 24개다. 원격 파일이 실제로 살아 있는지는 별도 검사해야 한다. 출연 태그가 없는 기록은 동영상 720건, 사진 9,032건, Instagram 4,115건이다. Instagram 공식 글의 이름 태그와 출연 태그를 따로 보관한다. 사진 7,078건은 날짜가 없다. 운영 DB·외부 계정·버킷에는 접속하지 않았다.

## 2. 바로 실행하기

전체 소스 ZIP을 풀고 `package.json`과 `compose.yaml`이 함께 있는 폴더를 연다. 기존 소스에 적용할 경우에는 v14.5.0 사본 위에 작은 Overlay ZIP의 파일만 같은 경로에 복사한다. 로컬 변경 사항과 겹치는 파일은 병합한다. 두 ZIP을 모두 적용할 필요는 없다.

### DB와 웹을 함께 실행

Docker Compose v2.24 이상으로 로컬에서 실행한다. 기본 설정은 외부 공급자 동기화를 끈 상태로 내장 자료를 가져온다. 첫 빌드에는 패키지 설치를 위한 네트워크가 필요하다.

```sh
docker compose up --build -d
docker compose logs -f init
docker compose ps
docker compose exec -T web python -m vault health
```

[WAV+ 열기](http://127.0.0.1:8080/#/media/vault?tab=feed) · [기록 점검](http://127.0.0.1:8080/#/media/vault?tab=health)

`init`은 스키마 설치, 기존 데이터 대조, 점검 큐 등록이 끝나면 정상 종료한다. `web`은 완성된 웹과 API를 같은 포트에서 제공한다. `worker`는 예약된 작업을 처리하고 `audit`은 재검사한다. 기본 DB 암호는 격리된 로컬 데모용이다. 실제 운영 시 첫 기동 전에 프로젝트 루트의 비공개 `.env`에 충분히 긴 임의의 영숫자 `POSTGRES_PASSWORD`를 지정한다. DB 포트는 호스트에 노출하지 않는다. 종료는 `docker compose down`으로 하며 보관 데이터가 필요하면 볼륨 삭제 옵션을 쓰지 않는다.

### 기존 GitHub Pages처럼 화면만 실행

Node.js 24 기준이다. 서버 설정이 없으면 동봉된 JSON과 브라우저 저장소를 사용한다.

```sh
npm ci
npm run dev
```

[화면 열기](http://localhost:5173/#/media/vault?tab=feed) · 홈의 WAV+ 또는 Signal & Media → WAV+로 들어간다. 정적 빌드는 `npm run build` 후 `dist/`에 생성된다. 정적 웹만 올리면 DB, 서버 동기화, 백업은 실행되지 않는다.

### Docker 없이 전체 실행

로컬에서 Node.js 24, Python 3.12, PostgreSQL 16, FFmpeg와 ffprobe를 사용한다. 다음은 로컬 PostgreSQL 인증이 설정된 Bash 예시다. 데이터베이스가 이미 있으면 생성 줄은 생략한다.

```sh
npm ci
node scripts/vault-events.mjs > /tmp/wav-events.json
VITE_ARCHIVE_API=same-origin npm run build
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r vault/requirements.txt
createdb wav
export DATABASE_URL=postgresql:///wav
export VAULT_EVENTS=/tmp/wav-events.json
python -m vault init
python -m vault seed
python -m vault audit
python -m vault health
SERVE_BUILD=1 python -m uvicorn vault.app.api:api --host 127.0.0.1 --port 8080
```

같은 환경 변수를 설정한 별도 프로세스에서 `python -m vault daemon worker`와 `python -m vault daemon audit`을 각각 실행한다. 화면 작업 중에는 개발 서버의 `VITE_ARCHIVE_API`를 API 원점으로 지정해도 된다. `VAULT_EVENTS`가 없으면 seed가 Node로 일정을 직접 읽는다. 원격 PostgreSQL을 사용하는 경우 스키마 소유자 전용 DSN을 서버 프로세스의 `DATABASE_URL`로 설정한다. 세션 단위 advisory lock을 쓰므로 워커에는 직접 연결 또는 세션 풀을 쓴다. Compose 기본 설정은 자체 DB를 사용한다.

## 3. 과거 자료 전수 대조와 백업

기본 실행에는 다음 설정이 필요 없다. 원본 백업과 공개 권한이 있는 자료부터 연결한다. 서버 키는 웹 빌드 환경이나 Git 저장소에 넣지 않는다.

```sh
mkdir -p vault/private/originals
test -e vault/private/settings.env || cp vault/.env.example vault/private/settings.env
test -e vault/private/grants.json || printf '{}\n' > vault/private/grants.json
```

위 두 파일이 있는 경우 덮어쓰지 않고 기존 파일을 사용한다. Compose의 `/inputs`는 호스트의 `vault/private`를 읽기 전용으로 연결한다. 컨테이너 UID 10001에 읽기 권한이 있어야 한다. 직접 실행할 때는 환경 변수를 서버에 주입하고 `IMPORT_ROOT`, `GRANT_FILE`을 서버 절대 경로로 지정한다.

| 서버 변수 | 연결할 값 |
|---|---|
| IG_LOGIN, IG_VERSION | instagram 또는 facebook, 앱에서 허용된 Graph API 버전 |
| IG_ACCOUNT_ID, IG_TOKEN | 읽기 권한이 있는 계정의 숫자 ID와 액세스 토큰 |
| IG_OFFICIAL, YT_OFFICIAL | 공식 운영 계정임을 확인한 경우에만 각각 1 |
| IG_PUBLIC_METADATA | 공개 권한이 있는 Graph 글·제목·원문 링크를 보이려면 1. 기본값 0에서는 개별 공개 허가가 있는 항목만 제공 |
| YT_CHANNEL_ID, YT_API_KEY | 채널 ID와 서버용 YouTube Data API 키 |
| AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, S3_BUCKET | 비공개 버킷 쓰기와 검증에 사용하는 자격 증명 |
| S3_ENDPOINT, AWS_REGION | R2는 계정 엔드포인트와 auto, AWS S3는 빈 엔드포인트와 실제 리전 |
| GRANT_FILE | Compose에서는 /inputs/grants.json |
| MEDIA_HOSTS | 사용을 허가받은 추가 원본 호스트를 쉼표로 구분 |
| CHECK_REFERENCES, DEEP_VERIFY | 각각 1일 때 허용 호스트의 외부 참조 HEAD, 보관본 스트림 SHA-256 재검사. 전송량과 비용 확인 |
| SCAN_SECONDS | 전체 순회가 끝난 뒤 다음 실행까지의 초. 기본값 21600 |
| WEB_ORIGINS | 프런트엔드 원점 목록. 경로와 끝 슬래시를 뺀 뒤 쉼표로 구분 |
| SUPABASE_ISSUER | 기존 프로젝트의 https://PROJECT.supabase.co/auth/v1 |

`grants.json`은 게시물 키 단위다. 실제 승인 근거로 바꾸기 전에는 빈 객체를 유지한다. 아래는 형식 예시다. 게시물의 모든 자식에 대한 권한이 있을 때만 허용한다. `archive`는 보관, `publish`는 사이트에서 파일 제공, `reference`는 승인 증빙, `expires`는 선택 사항이며 시간대가 포함된 ISO 날짜다. 정식 음원이나 복제 허가가 없는 영상은 등록하지 않는다.

```json
{
  "owned:clip001": {
    "archive": true,
    "publish": false,
    "reference": "해당 원본에 대한 실제 사용 허가 문서 번호",
    "expires": "2027-06-30T23:59:59+09:00"
  }
}
```

Instagram은 `instagram:게시물_shortcode`를 쓴다. 인스타그램 원본 URL은 Graph가 반환하는 인코딩본일 수 있다. 파일 크기나 해상도를 원촬영본과 동일하다고 보장하지 않는다. 복제 허가가 없는 YouTube는 업로드 목록과 ID만 대조하고 화면에서 공식 플레이어로 연다.

설정을 적용한 뒤 한 번 순회한다. 실행 중인 정기 스캐너와 같은 계정을 동시에 수동 실행하지 않는다.

```sh
docker compose up -d --force-recreate web worker audit
docker compose exec -T worker python -m vault scan instagram
docker compose exec -T worker python -m vault scan youtube
docker compose exec -T worker python -m vault audit --force
docker compose exec -T worker python -m vault health
docker compose exec -T worker python -m vault report > coverage.csv
```

정기 실행은 설정한 공급자 프로필만 켠다.

```sh
docker compose --profile instagram --profile youtube up -d
docker compose logs -f instagram youtube worker
```

- 이미 본 게시물도 끝까지 순회하며 자식 페이지를 모두 읽고 게시물·순번·작업·다음 커서를 한 트랜잭션으로 커밋한다. 다음 페이지가 있으면 과거 방향으로 계속 간다. Instagram은 after, YouTube는 nextPageToken을 쓴다.
- 429, 지연 응답과 일시 장애에 지수 백오프와 Retry-After를 적용한다. 반복 커서나 불완전한 자식 응답은 성공 처리하지 않는다. 같은 명령을 재실행하면 마지막으로 커밋한 페이지 다음부터 읽는다. 커서가 만료된 경우 `scan instagram --reset` 또는 `scan youtube --reset`으로 새 스캔을 시작한다. 보관본은 유지한다.
- 원본은 임시 디스크로 스트리밍하며 크기와 해시를 확인하고 멀티파트 업로드한다. 기본 파일 한도는 영상 2 GiB, 사진 80 MB다. 저장 키는 `instagram/2026-12/SHORTCODE_0.mp4`와 `instagram/2026-12/SHORTCODE_0.thumb.webp` 형식이다. 날짜는 KST, 순번은 0부터 시작한다.
- HTTP 403·404·410 또는 주소 만료 시 Graph ID로 주소를 갱신한다. 승인된 원본과 미리보기를 확인하고 끊어진 파일·0바이트·크기 불일치를 재수집한다. SHA-256 일치와 pHash 해밍 거리 3 이하를 후보로 분리한다. 영상의 pHash는 대표 이미지 기준이다. 중복, 원본 변경, 순번 충돌과 출연 근거 부족은 자동 삭제·강제 교체하지 않는다.
- `review`와 `dead` 작업은 원인을 확인한다. 승인 또는 원본을 보완한 뒤 `python -m vault retry --post instagram:SHORTCODE`로 해당 게시물의 재처리 가능한 작업을 되살린다. 작업 실행은 `daemon worker`가 담당한다. `work`는 현재 처리할 수 있는 작업만 소진한다.
- 완료 판단은 계정별 마지막 커서, 등록된 자식 수, 보관 승인 대상별 원본·미리보기 검증, 남은 큐, 소유자의 원본 내보내기 목록을 각각 대조한다. API 바깥의 삭제·비공개·미제공 자료는 계정 소유자가 가진 정식 내보내기로 보완한다. `done=true`는 페이지 순회 완료다.

## 4. 직접 보관한 파일과 검증한 태그

권한이 확인된 원본을 `vault/private/originals`에 넣고 `vault/private/import.jsonl`에 게시물당 한 줄로 쓴다. 아래는 실제 배포 데이터와 분리한 예시다. 파일별 이름은 `file:` 뒤에 적는다. Instagram 자료를 병합할 때는 실제 shortcode와 기존 child ID를 유지한다. 기존 manifest가 있는 게시물은 Graph 재순회 시 그대로 보존한다.

```json
{"platform":"owned","account":"local","post_id":"clip001","day":"2026-12-01","title":"테스트 원본","source":"https://example.org/approved","official":false,"category":"carousel","evidence":"출처 문서","items":[{"id":"image1","kind":"IMAGE","url":"file:photo.jpg","tags":{"hair":["pinkHair"],"outfit":["jacket"],"era":["활동기"]}},{"id":"clip1","kind":"VIDEO","url":"file:clip.mp4","preview":"file:poster.jpg"}]}
```

```sh
docker compose exec -T worker python -m vault manifest /inputs/import.jsonl
docker compose exec -T worker python -m vault audit --force
```

`vault/private/curate.json`은 수동 확인용이다. 아래 멤버·무대·일정은 입력 구조 예시이며 실제 자료에 적용하지 않았다. 멤버 목록은 확인한 전체 출연진을 넣는다. 날짜, 방송, 곡, 회차가 같을 때 묶인다. 같은 순간에 각 영상의 시계가 가리키는 값의 차이를 밀리초로 보정한다.

```json
{
  "items": [{
    "post": "owned:clip001",
    "seq": 1,
    "members": ["S20", "S21"],
    "evidence": "해당 영상 확인 위치 또는 승인 문서",
    "tags": {"era":["활동기"]},
    "stage": {"show":"테스트 공연","song":"테스트 곡","edition":"1","angle":"focus","offset_ms":200,"fps":30}
  }],
  "events": [{
    "id":"example-result","date":"2026-12-01","time":"18:00",
    "type":"result","title":"예시 발표일","source":"https://example.org/notice",
    "status":"confirmed","members":[]
  }]
}
```

```sh
docker compose exec -T worker python -m vault curate /inputs/curate.json
docker compose exec -T worker python -m vault subtitles /inputs/captions.vtt --post owned:clip001 --lang ko
```

서버에 올리는 자막은 공개 허가된 SRT 또는 VTT만 쓴다. 한 게시물에 영상이 여러 편이면 챕터는 첫 영상에 열린다. 별개 타임라인이 필요한 클립은 고유한 owned 게시물로 나눈다. 다음 스캔에서 임의로 출연진을 만들지 않는다. 편집 후 API 캐시는 최대 60초 후 반영된다.

## 5. 기능별 확인 위치

| WAV+ 메뉴 | 실제 동작 |
|---|---|
| 인스타그램 | TanStack Virtual의 행 단위 가상화, 지연 썸네일, 클릭 또는 키보드 실행 후 뷰어 마운트. 좌우로 앨범, 상하로 게시물 이동. 확대 중에는 사진 이동을 우선 |
| WAV Replay | 월·연 단위 KST 활동 합산, 시청·저장·최애 추가 횟수, 화면에 머문 시간과 기기 보유 현황. 이전에 수집하지 않은 활동은 소급 추정하지 않음 |
| 스타일 | 같은 자식 항목에 머리색, 착장, 활동기 조건이 모두 붙은 자료 검색. 단체 사진의 태그는 해당 사진 기준 |
| 무대·직캠 | 날짜·프로그램·곡·회차로 묶고 멤버 시점 전환. 허가받은 두 원본은 프레임 시각으로 편차 보정. YouTube는 공식 IFrame API의 초 단위 이동 |
| 케미 연대기 | 2명 이상 공통 출연 태그를 연도·활동기로 집계. 전원 태그, 선택한 인원만, 히트맵 셀 필터 제공. 한 글이 두 활동기에 걸치면 각 칸에 한 번씩 등장 |
| Objekt 도감 | 기존 MY WAV 소장 수량 또는 불러온 계정 데이터와 마스터 목록 대조. 같은 종류 여러 장은 보유율에 한 번만 반영 |
| 일정 | 행사, 공연, 방송, 응모 시작·마감, 확인된 발표일, D-Day 및 알림 포함 ICS 내보내기. 실제 알림은 기기 캘린더에 추가해야 동작 |
| 장면 찾기 | 기존 메모, 공개 챕터, 로컬 자막과 DB 타임코드 대사 검색. 로컬 파일은 기기에 유지. 원본은 밀리초 단위 요청, YouTube는 플레이어 허용 위치로 이동 |
| 멤버의 여정 | S01~S24 공개일, 디멘션, 발매, 행사와 월별 대표 공식 영상 |
| tripleS Radio | 공식 영상 중 미시청과 기기 최애 우선. 종료 신호로 다음 편 재생. 오디오 모드는 허용된 자체 보관 동영상만 제공. 브라우저에 따라 재생 버튼 필요 |
| 기록 점검 | 출처별 게시물·개별 항목·구성 미확인·보관 완료·태그 누락 수와 DB 작업 현황. 자세한 원인과 게시물은 운영자 CSV 또는 SQL에서 확인 |

## 6. 배포와 운영

- Supabase 계정은 기존 MY WAV 로그인 흐름을 쓴다. 프런트 빌드에 공개 값 `VITE_WAV_URL`과 `VITE_WAV_PUBLIC`을 지정한다. 백엔드는 `SUPABASE_ISSUER`와 JWKS, ES256 또는 RS256, 인증 대상과 만료를 확인한다. 비밀 키나 서비스 역할을 브라우저에 넣지 않는다. 초기에는 IndexedDB와 기존 기기 상태에 보관한다. Replay 또는 Objekt의 계정 기록 연결에서 명시적으로 보낼 때만 이력을 전송한다. `DELETE /v1/me`는 해당 인증 사용자의 WAV+ 서버 기록만 지운다.
- Pages를 유지하면 API를 별도 HTTPS 원점에서 운영하고 빌드 시 `VITE_ARCHIVE_API=https://서버주소`를 넣는다. 루트 경로까지 지정하고 `/v1`은 붙이지 않는다. 서버에는 Pages의 원점을 WEB_ORIGINS에 등록한다. 정적 JSON을 갱신한 뒤 별도 서버의 seed도 같은 배포 자료로 다시 실행한다.
- 이전 버전 전용 자동 설치 워크플로는 v15를 받지 못한다. GitHub Pages 배포가 필요하면 작업 브랜치에서 `vault/auto-sync-v15.yml.example`을 검토한 뒤 `.github/workflows/auto-sync-v15.yml`로 사용한다. v14.5.0 원래 동기화·빌드·게시 단계를 옮기고 구 버전 ZIP 설치 부분은 제거했다. 중복 게시를 피하도록 이전 스케줄과 조정한다. 이 패키지는 Actions 실행이나 사이트 게시를 수행하지 않는다.
- 운영 전 프록시에서 HTTPS, 요청 크기·속도 제한, 오류 로그 비식별 처리, 허가된 원점만 허용하는 정책을 검토한다. 권한 파일, 운영자 CSV, OAuth 토큰과 개인 이력은 정적 배포 대상에서 제외한다. 버킷 쓰기와 읽기 권한을 최소화하고 실제 기기에서 Range 응답, 교차 원점 재생, 네트워크 전환을 점검한다. 임시 다운로드 주소의 유효기간은 1시간이다. 권한 철회 시 신규 주소 발급은 차단되지만 이미 발급한 주소는 만료 전 사용될 수 있다.
- DB 스냅샷과 복구 연습, 버킷 버전 관리 또는 별도 사본, 보존 기간과 삭제 요청 처리를 운영 정책에 맞춰 구성한다. 단일 버킷 쓰기만으로 영구 보존을 보증할 수 없다. 원본을 다시 받을 수 없으면 별도 백업으로 복원한다.

```sql
SELECT * FROM wav15.coverage ORDER BY platform;
SELECT platform, account_id, pages, scanned, done, updated_at FROM wav15.sync_checkpoints;
SELECT task, state, count(*) FROM wav15.jobs GROUP BY 1,2;
SELECT post, seq, code, detail FROM wav15.issues WHERE resolved_at IS NULL ORDER BY detected_at DESC LIMIT 100;
SELECT post, sequence_index, status FROM wav15.media_items
WHERE grant_ref IS NOT NULL AND (status <> 'ready' OR nullif(storage_url,'') IS NULL OR nullif(thumbnail_url,'') IS NULL);
```

## 7. 검증 재실행

테스트 전용 PostgreSQL DB 이름은 wav15_test다. 이 DB에서만 wav15 스키마를 초기화한다. 운영 DB에 테스트 DSN을 지정하지 않는다.

```sh
npm run verify
npm test
VITE_ARCHIVE_API=same-origin npm run build
node scripts/verify-v6-build.mjs
npx playwright install chromium
node vault/tests/media.mjs
TEST_ROOT=http://127.0.0.1:8080/ node vault/tests/ui.mjs
python -m pip install -r vault/requirements-test.txt
createdb wav15_test
WAV_TEST_DATABASE_URL=postgresql:///wav15_test python -m unittest discover -v vault/tests
```

정적 화면을 따로 검사할 때는 API 변수를 빼고 `npm run build` 후 `node vault/tests/ui.mjs`를 실행한다. 운영 자격 증명을 넣지 않은 별도 로컬 환경에서 테스트한다.

로컬에서 기존 테스트 92개와 Vitest 22개, PostgreSQL 기반 백엔드 테스트 11개가 통과했다. Chromium에서 390×920과 1440×920 두 크기로 11개 화면을 검사했다. 재생 테스트는 무음 MP4를 생성해 사용했고 Graph, YouTube API와 S3는 모의 응답으로 검증했다. 실제 계정 로그인, 외부 플레이어, 운영 버킷, 실기기, Docker Compose 컨테이너 실행, GitHub Actions 배포와 대규모 동시 접속은 확인하지 않았다.
