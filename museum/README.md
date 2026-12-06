# THE 24TH ROOM

## 24 PORTRAITS — THE ANDLESS EDIT

입구와 각 ROOM에서 **ANDLESS 공식 포토**를 열 수 있습니다. S01–S24의 공식 개인 포토와 공개일을 확인하고, 기존 ASSEMBLE24 사진을 별도 전시에 모았습니다.

[24인 초상 출처 및 업데이트 검수](docs/PORTRAIT-RENEWAL-KO.md)

## The Objekt Museum

입구의 **오브젝트 미술관**에서 WAV ARCHIVE에 실린 Objekt 12,095점을 만나보세요. 다섯 기준으로 벽면을 펼치고 작품 코드로 바로 이동할 수 있습니다. 각 ROOM 아래에는 멤버의 작품 벽면이 있습니다. 마음에 든 작품을 담아 전시실을 만들고 링크, 설정 파일, 색면 포스터로 남길 수 있습니다.

작품 벽면에 들어가면 보이는 Objekt 사진부터 불러옵니다. 감상실에서는 앞면과 뒷면을 바꿔 보고 원본 주소를 열 수 있습니다. 무한 벽면의 색은 카탈로그 배경색을 사용합니다.

- [휴대폰 배포와 큐레이션 관리](docs/OBJEKT-UPDATE-KO.md)
- [검수 및 성능 보고서](docs/OBJEKT-RELEASE-REPORT-KO.md)
- [카탈로그와 수량](docs/OBJEKT-CATALOG-AUDIT-KO.md)
- [이미지 출처 및 이용 범위](docs/OBJEKT-MEDIA-SOURCES-KO.md)

## The Complete Collection

**작품 읽기**에서 24개 방의 새 에디토리얼과 세 곡을 펼칠 수 있습니다. 음원에는 발매판과 크레딧을, 영상과 일정에는 공식 원문을 연결했습니다.

- [콘텐츠 감사와 검수 결과](docs/COMPLETE-COLLECTION-REPORT-KO.md)
- [휴대폰 업데이트와 콘텐츠 관리](docs/COMPLETE-COLLECTION-GUIDE-KO.md)

## The Living Museum

입구의 **전시 로비**에서 오늘의 작품과 기획전을 살펴봅니다. **별자리**에서 본 방의 빛을 이어 보거나, **두 방의 전시**에서 만날 수 있는 276가지 조합을 골라 보세요. **나만의 전시**는 작품 순서와 표지를 편집하고 링크로 관람을 이어 줍니다. **포스터 제작실**에서는 전시를 다섯 가지 규격의 인쇄물로 내보낼 수 있습니다. 스물네 방을 관람한 뒤에는 ROOM 00과 관람의 마지막 장이 열립니다.

- [휴대폰으로 전시 업데이트](docs/LIVING-UPDATE-KO.md)
- [전시·출처·에셋 관리](docs/LIVING-CONTENT-KO.md)
- [기능과 성능 검수](docs/LIVING-QA-KO.md)
- [전체 변경 파일](docs/LIVING-FILES-KO.md)

## Beyond the Portrait

전시 지도에서 **전시 안내**를 열면 ANDLESS 기획전의 도록과 큐레이터 투어를 볼 수 있습니다. 각 방의 **작품 읽기**에 인물 초상, 사진의 맥락, 공개 인터뷰의 발언, 선곡과 발견 요소를 담았습니다. 스물네 방의 관람을 마치면 기존 엔딩에서 ROOM 00으로 이어집니다.

- [휴대폰으로 확장판 적용하기](docs/EXPANSION-DEPLOY-KO.md)
- [방별 콘텐츠와 기획전 관리](docs/EXPANSION-EDIT-KO.md)
- [24개 방 콘텐츠와 공식 자료 출처](docs/EXPANSION-SOURCES-KO.md)
- [기능·성능 검수](docs/EXPANSION-QA-KO.md)
- [수정 파일 목록](docs/EXPANSION-FILES-KO.md)

**24 Girls. 24 Worlds. One Universe.**  
**CREATED BY @bbangshion**

tripleS의 스물네 멤버에서 출발한 독립 디지털 전시입니다. 전시 지도에서 순서를 골라 관람하고, 방마다 빛·재료·형태를 조작할 수 있습니다. 관람 기록은 기기 안에 남고 24개 방을 모두 열면 마지막 상영이 열립니다.

## 열기

Node.js 22 이상에서 아래 명령을 실행합니다. 패키지를 내려받는 단계 없이 빌드합니다.

```sh
npm run build
npm test
npm run preview
```

브라우저에서 [http://localhost:4173/](http://localhost:4173/)을 엽니다. 빌드 결과는 `dist/`에 만들어집니다. 현재 저장소에는 기존 ZIP 배포 워크플로를 통해 적용할 수 있습니다.

## ANDLESS 아트 디렉션 업데이트

도면형 전시 지도와 작품 감상 모드를 추가하고, 각 방의 사진 마운트와 직접 조작 방식을 다듬었습니다. 이전 관람 진행도와 마지막 방 주소를 이어서 사용할 수 있습니다.

- [현재 공개 저장소에 ZIP 적용](docs/ANDLESS-UPDATE-KO.md)
- [ANDLESS 공식 사진 조사와 방별 개선](docs/ANDLESS-PHOTOS-KO.md)
- [변경 목록과 검수 결과](docs/ANDLESS-QA-KO.md)

## 파일

| 경로 | 내용 |
| --- | --- |
| `src/registry.js` | 24개 작품의 이름, 팔레트, 조작 이름, 큐레이터 노트 |
| `src/rooms/s01.js`–`s24.js` | 작품별 Canvas 회화와 반응 속도 |
| `src/art-direction.js` | 방별 사진 마운트·사진 배치·모바일 비율과 직접 조작 궤적 |
| `src/floor-plan.js` | 도면형 지도 및 방 좌표 |
| `src/style.css` | 공통 디자인과 방별·화면별 판형 |
| `src/portraits.json` | 24개 공연 사진의 출처, 이용 조건, 로컬 파일 이름 |
| `src/i18n.js` | 한국어·영어·일본어 인터페이스 |
| `src/journey.js`, `src/ticket.js`, `src/audio.js` | 관람 기록, PNG 티켓, 합성 환경음 |
| `scripts/build.mjs`, `scripts/worker.js` | 해시가 붙은 정적 빌드, 오프라인 복구 |
| `.github/workflows/pages.yml` | GitHub Pages 빌드와 배포 |
| `docs/` | 모바일 배포, 작품·사진 관리, 디자인, 조사 및 검수 결과 |

- [Android에서 GitHub Pages 배포](docs/DEPLOY-KO.md)
- [사진과 작품 관리](docs/CONTENT-KO.md)
- [전시 디자인과 기술 구성](docs/DESIGN-KO.md)
- [triples.love 등재 프로젝트 조사](docs/RESEARCH-KO.md)
- [첫 공개 버전 검수](docs/QA-KO.md)

tripleS 이름과 멤버 표기는 [공식 프로필](https://www.triples-official.jp/profile/)을 확인했습니다. 포함한 인물 사진은 K-POPIT의 ASSEMBLE24 쇼케이스 공개 기록으로, 각 방에서 Wikimedia Commons 원본과 CC BY 3.0 이용 조건을 열 수 있습니다. 전시 해석과 작품은 팬메이드입니다.
