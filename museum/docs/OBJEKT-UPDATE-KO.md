# THE OBJEKT MUSEUM 운영 가이드

## 휴대폰에서 기존 배포 업데이트

1. 최신 전체 ZIP을 내려받습니다. GitHub에 올릴 때 파일명은 **the-24th-room.zip**입니다.
2. GitHub의 기존 **the-24th-room** 저장소 기본 브랜치 최상단에 압축 상태로 올립니다. **Add file → Upload files → Commit changes** 순서입니다. 파일 업로드가 숨겨져 있으면 브라우저의 데스크톱 사이트 보기를 사용합니다.
3. **Actions → Deploy THE 24TH ROOM from ZIP**에서 빌드와 배포가 모두 초록색인지 확인합니다. 자동 실행이 보이지 않으면 이미 설치된 같은 워크플로에서 **Run workflow**를 누릅니다.
4. 기존 주소를 새로고침합니다. 메인 화면의 **현재 기획전 · 오브젝트 미술관** 또는 S21의 **작품 벽면**을 누릅니다. 무한 벽면에서 작품 하나를 열고 기존 ROOM과 왕복해 봅니다.

키가 유지되는 같은 도메인과 같은 브라우저에서 기존 관람 기록을 이어갈 수 있습니다. 공개 전 시험 브랜치에 커밋하는 소스 배포 방식이라면 [GitHub Pages의 게시 소스 안내](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)를 참고합니다.

### 변경 ZIP 적용과 복구

변경 ZIP은 **PHASE 4 The Complete Collection 전체판**에 덮어씁니다. 압축을 풀고 두 파일의 상단 폴더 `the-24th-room/`를 같은 위치에 합칩니다. 변경 파일 목록은 `docs/OBJEKT-FILES-KO.md`에 있습니다. ZIP 배포 워크플로에 올릴 때는 합친 전체 프로젝트를 `the-24th-room/` 상단 경로를 보존해 다시 압축합니다.

이전 배포를 복구할 때는 직전 전체 ZIP을 `the-24th-room.zip`으로 올립니다. 기존 ROOM 관람 및 개인 전시 기록은 별도 키에 저장됩니다. 이번 Objekt 관람 기록은 Phase 5를 다시 열었을 때 같은 기기에서 이어집니다.

### 소스 검증

Node.js 22 이상을 사용합니다. 패키지 설치 단계는 없습니다.

```sh
npm run verify:objekt
npm run verify:content
PAGES_BASE=/the-24th-room npm run build
npm test
```

`.github/workflows/pages.yml`과 기존 ZIP 배포 워크플로를 사용할 수 있습니다. 소스를 저장소에 직접 두는 경우 **Verify Objekt snapshot**이 관련 PR과 수동 실행에서 검증합니다. 선택 입력 `collect_candidate`는 검토용 아티팩트를 만들며 배포 워크플로와 별개입니다.

## 새 Objekt 검토

| 관리 위치 | 편집 내용 |
| --- | --- |
| `public/objekt/catalog/` | WAV ARCHIVE 데이터를 검증해 발행한 매니페스트와 멤버·단체별 샤드 |
| `public/objekt/editions.json` | 기획전, 패션 전시, 도록의 제목·서문·실제 Objekt 슬러그·선곡 |
| `public/objekt/walls.json` | ROOM별 벽면 안내 문구 |
| `src/objekt/copy.js` | 한국어·영어·일본어 UI 문구 |
| `src/objekt/installation-art.js` | 작품 열 점의 드로잉과 조작 설명 |
| `src/content/albums/` | 바로잡은 공식 앨범·트랙 ID와 원문 |
| `docs/OBJEKT-MEDIA-SOURCES-KO.md` | 이미지 출처, 파일 이용 범위, 이미지 승인 목록 작성법 |

동일한 기준판을 WAV ARCHIVE와 비교할 때는 WAV ZIP 안의 `objekt-collection/data/objekt-top.json`을 꺼내 사용합니다. 그 파일을 같은 값으로 두고 읽기만 합니다. 카탈로그 파일을 손으로 나눌 필요가 없습니다.

```sh
node scripts/catalog-tools.mjs \
  --input ../wav-archive-main/objekt-collection/data/objekt-top.json \
  --previous public/objekt/catalog \
  --output ../objekt-candidate/catalog \
  --report ../objekt-candidate/report.json
node scripts/catalog-tools.mjs --verify ../objekt-candidate/catalog
```

1. 후보 보고서에서 신규·변경 건, 시각과 분류, 코드와 출처를 확인합니다.
2. 공식 자료 및 이미지 허가 문서가 있으면 별도 기록합니다. 기존 작품의 슬러그, 공식 코드, 멤버 ID는 영구 참조에 필요합니다.
3. 검토를 마친 **후보 카탈로그 폴더 전체**를 `public/objekt/catalog/`에 적용합니다.
4. `npm run verify:objekt`와 `npm run build`로 전시 링크, 색채·시즌·시간별 벽면 위치, 해시가 일치하는지 확인합니다.
5. 기획전과 대표작을 브라우저에서 한번 열어 본 뒤 배포합니다.

수동 CI 후보는 WAV ARCHIVE가 사용한 공개 메타데이터 주소를 요청합니다. 요청 실패나 앱에서 검토되지 않은 후보는 현재 사본에 영향을 주지 않습니다. 이번 작업에서 라이브 응답 정상 여부는 확인되지 않았습니다. 입력 파일 방식으로 같은 25개 샤드를 재현할 수 있습니다.

## 이미지와 작품 설명

작품 벽면과 감상실은 카탈로그에 있는 원본 주소에서 사진을 직접 불러옵니다. 목록은 화면 가까운 사진만 로딩합니다. 사진이 열리지 않으면 카탈로그 색면을 표시하고 원본 보기 링크를 남깁니다. 무한 벽면 전체 보기와 PNG 내보내기에는 작품 코드와 카탈로그 색면을 사용합니다. 사진 이용 허가가 문서로 확보되면 `scripts/prepare-objekt-media.py`에서 로컬 파일과 허가 범위를 먼저 검증하세요. WebP 크기 세 가지와 색채・명도・투명도・해시를 기록하는 명령은 이미지 출처 문서에 있습니다. ZIP에는 신규 Objekt 원본 파일을 포함하지 않습니다. 출처 서버의 이용 조건을 따르고, 이미지 파일을 배포하거나 PNG에 포함할 때는 허가 범위를 별도로 확인합니다.

사진을 직접 보았을 때 확인할 수 있는 구도나 조명을 짧게 씁니다. 색상값만 가져온 경우에는 **카탈로그 배경색**이라고 적습니다. 시기는 원문의 발행일, 촬영일, 등록일 중 확인한 값 그대로 둡니다. 음악은 공식 관련성이 확인되는 경우 출처를 붙이고, 선곡은 감상의 맥락을 한 문장으로 적습니다. 번역 순서는 한국어·영어·일본어입니다. 짧은 제목·메뉴·캡션은 문장부호 없이 다듬고 공식 명칭·곡명·인용과 브랜드 슬로건은 원문을 따릅니다.
