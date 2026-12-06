# 전시 콘텐츠 운영

전시 화면에서 **전시 지도 → 전시 안내**를 열면 ANDLESS 기획전, 도록, 관람 동선, 야간 관람으로 이어집니다. 각 ROOM의 **작품 읽기**에는 해당 방의 원고만 들어옵니다. 언어 배열 순서는 **한국어 / 영어 / 일본어**입니다.

| 바꿀 내용 | 편집할 경로 |
| --- | --- |
| 멤버 생년월일·공개 기록·참여 디멘션 일부 | `src/exhibition/profiles/s21.json`과 같은 방별 파일 |
| 공식 표기·공통 큐레이터 노트 | `src/registry.js`의 해당 ROOM |
| 초상, 사진 해설, 작품 팔레트, 발견 문구, 선곡 이유, 발언 | `src/exhibition/collections/andless/rooms/s21.json`과 같은 방별 파일 |
| 인터뷰 출처, 발매 정보, 사진 출처의 공통 자료 | `src/exhibition/sources.json` |
| 현재 기획전 서문, 전시 표지, 도록의 장과 순서 | `src/exhibition/collections/andless/edition.json` |
| 기획전 목록 | `src/exhibition/collections/editions.json` |
| 투어 순서와 현재 기획전 주소 | `src/tour-routes.js` |
| 기존 24개 방의 설치 작품과 조작 | `src/rooms/`, `src/art-direction.js` |
| 공통 안내의 한·영·일 번역 | `src/exhibition/labels.js`, `src/i18n.js` |

## 원고를 휴대폰에서 바꾸기

1. 전체 ZIP을 압축 해제합니다. 파일 관리 앱과 텍스트 편집기에서 해당 방의 JSON을 엽니다.
2. 세 언어를 함께 수정합니다. 따옴표와 쉼표를 유지합니다. 공식 자료 링크나 날짜가 바뀌면 원문을 확인한 날짜도 갱신합니다.
3. 발언의 경우 `quote.original`에 게재문 그대로의 짧은 구절을 유지합니다. 해당 출처의 언어가 KO·EN·JA 중 하나일 때 같은 언어의 번역 자리는 `null`을 써서 원문을 그대로 표시합니다. 기사 인터뷰는 분 단위 타임스탬프가 없으므로 `timestamp`가 `null`입니다. 확인되지 않은 발언은 `quote`를 지우고 내용을 공개하지 않습니다.
4. 이미 편집된 `the-24th-room/` 폴더 전체를 다시 압축합니다. 최상단에 폴더가 한 겹만 있어야 합니다. [휴대폰 배포 절차](EXPANSION-DEPLOY-KO.md)에 따라 올립니다. 소스를 GitHub에 풀어서 관리하는 저장소에서는 웹 편집기로 개별 파일을 수정할 수도 있습니다.

## 새로운 기획전

- `collections/andless/`를 새 기획전 ID의 폴더로 복제하고 `edition.json`과 해당 `rooms/` 원고를 작성합니다. 기존 `andless/`는 보존합니다.
- 목록에 등록하기 전에는 `state: "draft"`를 사용합니다. 공개할 때 `"published"`로 바꾸고 실제 날짜가 정해졌다면 `publishedAt`을 ISO 날짜로 적습니다. 기존 기획전과 새 기획전 모두 각자의 주소와 도록을 가집니다.
- 기획전 페이지는 `#/exhibition/새-ID`, 도록은 `#/book/새-ID`, 기획전 맥락이 적용된 방은 `?edition=새-ID#/s21` 형식을 사용합니다. `rooms`과 도록 `chapters`에 참여 방만 넣습니다. 첫 지도 안내를 바꾸려면 `currentCollection`을 옮깁니다.
- 사진을 교체할 수 있는 이용 범위를 먼저 확인합니다. 기존 파일을 보존하고, 새 AVIF와 WebP를 이름이 다른 파일로 `public/portraits/`에 추가합니다. 새 기획전의 `plates`에서 방 번호별로 `src/portraits.json`과 같은 구조의 출처·크기·파일 경로를 제공합니다. `notes` 및 `roomAccents`도 방 번호 단위로 덮어쓸 수 있습니다. 새 사진 정보는 그 기획전의 도록, 해당 기획전으로 들어간 방, 사진 해설에 적용됩니다.
- 투어를 공개한다면 `edition.json`의 `tours`에 설명과 ID를, `src/tour-routes.js`에 실제 방 순서를 함께 씁니다. `tours: []`인 기획전은 화면에 투어 링크를 표시하지 않습니다.
- 방별 글과 조작을 자료의 해석으로 읽을 수 있게 작성합니다. 사진과 공식 자료의 내용은 출처에 맞추고, 촬영일·게시일·콘서트 날짜를 용도에 맞게 구분합니다.

빌드와 검수 방법은 [휴대폰 배포 절차](EXPANSION-DEPLOY-KO.md), 출처 확인 현황은 [출처표](EXPANSION-SOURCES-KO.md)에 있습니다.
