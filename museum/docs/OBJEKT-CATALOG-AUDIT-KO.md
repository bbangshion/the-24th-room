# Objekt 카탈로그 검수

**검수일 2026-11-28 KST**

첨부 WAV ARCHIVE의 `objekt-collection/data/objekt-top.json`에 실린 tripleS 레코드 12,095개를 정적 전시 카탈로그로 변환했다. 원본 JSON의 SHA-256은 `ee53da7a3d5f13eb580cfffea127fe5ca7fc08b0cac4e05259befaefc4949a85`다. 해당 스냅샷에 들어 있는 작품만 집계했다. 최신 COSMO 전체 목록과의 대조는 완료하지 못했으므로 공식 전체 발행량으로 사용할 수 없다.

| 검사 | 결과 |
| --- | --- |
| UUID, 슬러그, 전체 소장 코드 | 각 12,095개 고유 값 |
| 개인 소장 코드의 멤버 기준 분리 | 24명 12,049개 |
| 그룹·조합 | 46개 중 소스가 멤버를 명시한 작품 37개 |
| 시즌 및 클래스 | 시즌 9종, 클래스 8종 |
| 원본 앞면 링크 | 12,095개, 고유 12,095개 |
| 원본 뒷면 링크 | 11,837개, 고유 10,019개, 빈 항목 258개 |
| 원본 링크 형식 검사 | 23,932개 통과, 형식 거부 0개 |
| 배경색 정규화 | 공백 정리 15개, RGB에서 16진수 변환 2개 |
| 작품 이미지 및 외부 미디어 요청 | 패키지 0개, 원본 미디어 본문 검수 0개 |
| 소스 기록 시각 | 2022-08-01T07:27:42.000Z ~ 2026-11-27T02:45:11.000Z |

### 작품 수

| 멤버 | 작품 | 멤버 | 작품 | 멤버 | 작품 |
| --- | ---: | --- | ---: | --- | ---: |
| S01 윤서연 | 604 | S09 카에데 | 561 | S17 린 | 425 |
| S02 정혜린 | 624 | S10 서다현 | 545 | S18 주빈 | 390 |
| S03 이지우 | 605 | S11 코토네 | 503 | S19 정하연 | 414 |
| S04 김채연 | 603 | S12 곽연지 | 469 | S20 박시온 | 421 |
| S05 김유연 | 639 | S13 니엔 | 499 | S21 김채원 | 393 |
| S06 김수민 | 602 | S14 박소현 | 467 | S22 설린 | 365 |
| S07 김나경 | 616 | S15 신위 | 460 | S23 서아 | 367 |
| S08 공유빈 | 621 | S16 마유 | 468 | S24 지연 | 388 |
| 그룹·조합 | 46 | | | | |

| 시즌 | 작품 | 클래스 | 작품 |
| --- | ---: | --- | ---: |
| Atom01 | 764 | Double | 6,509 |
| Binary01 | 1,219 | First | 3,838 |
| Cream01 | 961 | Motion | 176 |
| Divine01 | 1,394 | Premier | 129 |
| Ever01 | 1,490 | Special | 1,212 |
| Atom02 | 1,979 | Unit | 37 |
| Binary02 | 1,969 | Welcome | 190 |
| Cream02 | 2,147 | Zero | 4 |
| Divine02 | 172 | | |

### 날짜와 출처

카탈로그 날짜는 소스의 UTC `createdAt`을 한국 표준시로 변환한 날이다. 검수 보고서와 작품 데이터에 소스 시각을 유지했다. 공개일·발행일·촬영일은 이 값으로 확정할 수 없다. 62개의 원본 소장자 표기에서 멤버 영문명과 S번호를 정확히 대응했다. 개별 멤버 표기로 확인되지 않는 코드는 그룹 파일에 두고 원문을 유지했다. 그룹의 관련 멤버는 원본 `members`에서 정확히 식별되는 경우에만 연결했다.

원본 링크는 WAV ARCHIVE가 `originalFrontImage`, `originalBackImage`로 기록한 값이다. 정확한 HTTPS 호스트와 경로 형식으로 검사했다. 앞면 10,292개와 뒷면 10,317개는 WAV 원본에 기록된 단일 Cloudflare Images 계정으로 연결된다. `resources.cosmo.fans`는 앞면 1,802개와 뒷면 1,520개다. COSMO 하위 호스트에 앞면 1개가 있다. 링크별 응답·실제 미디어 해상도·콘텐츠·중복 이미지 해시는 확인하지 못했다. 반복된 뒷면 주소는 여러 판에서 사용하는 원본 소장 코드를 지우지 않고 보존했다.

COSMO 이용약관에서 플랫폼 콘텐츠와 제휴 저작물의 권리 귀속을 확인했다. 사진별 전시·파일 재배포·포스터 출력을 허용하는 문서는 확보하지 못했다. 스냅샷의 미디어 상태는 `link-only`다. 수록 주소는 관람객이 직접 선택할 때 열 수 있는 원본 참조다. 커뮤니티 썸네일과 자동 이미지 요청은 내보낸 데이터에 포함하지 않았다. [COSMO 서비스 이용약관](https://static.cosmo.fans/pages/terms.html)

공식 채널, 커뮤니티 소장 목록, 원본 파일 참조를 서로 구분한다. `objekt.top`은 첨부 WAV ARCHIVE가 사용한 커뮤니티 출처다. 공개 메타데이터 주소는 검색 도구에서 열리지 않았고, 별도 헤더 확인 요청도 5.5초 안에 응답을 받지 못했다. 라이브 최신성은 확보한 WAV 스냅샷 범위에서만 설명할 수 있다. [tripleS 공식 채널](https://www.triplescosmos.com/) · [objekt.top](https://objekt.top/?artist=tripleS) · [공개 메타데이터 주소](https://objekt.top/api/v1/collections?artist=triples)

전시의 색상 그룹은 첨부 자료에 기록된 `backgroundColor` 값을 기준으로 분류했다. 이미지의 대표색·픽셀 팔레트·밝기·명암 대비를 측정하지 않았다. `coloursBasis`는 배경 스와치의 출처를 명시한다.

### 파일 형식

카탈로그에는 `manifest.json`, `s01.json`부터 `s24.json`, `group.json`이 있다. 방별 JSON은 `manifest.fields`에 맞춰 디코딩되는 배열의 목록이다. 각 방은 최신 `createdAt` 우선으로 정렬한다. 날짜가 같으면 슬러그 순으로 정렬한다.

| 인덱스 | 필드 | 값 |
| --- | --- | --- |
| 0 | id | WAV 소스 UUID |
| 1 | slug | WAV 소스 슬러그 |
| 2 | officialCode | WAV 소스 전체 `collectionId`, 대소문자 보존 |
| 3 | number | WAV 소스 `collectionNo` |
| 4 | seasonIndex | `manifest.seasons` 인덱스 |
| 5 | classIndex | `manifest.classes` 인덱스 |
| 6 | catalogDate | `createdAt` 기준 한국 날짜 |
| 7 | background | 첨부 자료의 대문자 16진수 배경 스와치, 값이 없으면 `null` |
| 8–9 | frontUrl, backUrl | 클릭 가능한 원본 참조, 값이 없으면 `null` |
| 10 | groupLabel | 그룹 작품의 소장자 원문, 개인 작품은 `null` |
| 11 | relatedMemberIds | 확인한 소문자 멤버 ID 배열 |
| 12 | createdAt | 소스 UTC 시각 원문 |

`manifest.featured`는 각 파티션의 가장 최근 레코드에서 가져온 `[slug, officialCode, background, catalogDate]`다. 로비가 25개 파티션을 처음부터 모두 다운로드하지 않아도 대표 작품을 표시할 수 있다. `manifest.shards`에 경로·행 수·바이트 길이·SHA-256이 있고 `counts`에 실측 데이터 수가 있다. `manifest.aliases`를 사용하면 소장자 슬러그가 정확히 일치하는 멤버를 찾을 수 있다. 번호를 포함한 조합 슬러그는 `group`이다.

| 산출물 | 비압축 바이트 | gzip 바이트 | Brotli 바이트 |
| --- | ---: | ---: | ---: |
| 매니페스트 | 12,517 | 3,731 | 3,007 |
| 가장 큰 파티션 S05 | 224,581 | 50,053 | 40,249 |
| 카탈로그 전체 | 4,278,041 | 954,808 | 769,824 |

Node.js 24.22.3의 zlib로 파일별 압축 크기를 계산했다. GitHub Pages 전송량과 브라우저 초기 로딩을 측정한 수치는 별도 검수가 필요하다.

### 운영과 업데이트

Node.js 22 이상을 사용한다. `catalog-tools.mjs`를 현재 카탈로그와 같은 저장소에 두고, 공개 경로 밖에서 신규 후보를 만든다. 아래의 `public/catalog`은 프로젝트의 실제 카탈로그 경로로 변경한다.

```sh
node catalog-tools.mjs --verify public/catalog
node catalog-tools.mjs --input /path/to/objekt-top.json --previous public/catalog --output review-catalog --report review-report.json
node catalog-tools.mjs --verify review-catalog
```

공개 메타데이터 서비스의 이용 조건과 접근 가능성을 별도로 확인한 뒤, 아래 명령의 후보 모드를 사용할 수 있다. 기존 카탈로그 경로가 검증을 통과해야 요청을 시도한다. 다운로드는 JSON 본문으로 제한한다. 이미지 다운로드와 발행 단계는 실행하지 않는다.

```sh
node catalog-tools.mjs --from-api --previous public/catalog --output review-catalog --report review-report.json
```

이전 작품 ID가 하나라도 사라지거나 최신·최초 범위가 축소되거나 기존의 안정 식별자·원본 링크가 누락되면 후보를 거부한다. 후보와 감사 보고서는 새 경로를 사용한다. 전체 건수가 같아도 코드·멤버 참조와 변경된 행을 살핀 뒤 반영한다. 공식적으로 삭제된 작품 또는 교정된 고유 코드는 수동 검토와 별도 교정 이력이 필요하다. 마지막 검증된 카탈로그를 복구하려면 저장소에서 해당 카탈로그 파일 버전을 복원한다. WAV ARCHIVE 수정이나 외부 발행은 이 도구의 작업 범위에 없다.

### 실행한 검사

- 25개 파일에서 전체 12,095개 레코드의 UUID, 슬러그, 소장 코드, UTC 시각, 원본 URL 일치 확인
- 같은 입력과 검수일로 26개 공개 파일을 바이트 단위로 재생성
- URL 허용 형식, 중복 충돌, 잘못된 날짜, 부분 입력·구버전 거부, 후보 경로 검사
- 카탈로그 손상 감지와 이전 카탈로그 보전 확인
- Node 테스트 6개 통과

```sh
WAV_SNAPSHOT_TEST_INPUT=/path/to/objekt-top.json WAV_SNAPSHOT_VERIFY_DIR=public/catalog node --test catalog-tools.test.mjs
```

`report.json`에는 전체 수량, 배경색 및 호스트 집계, 분류별 수량과 그룹 이름 원문이 들어 있다.
