# 전시 및 작품 관리

## 매일의 전시를 편집할 때

| 파일 | 관리하는 내용 |
| --- | --- |
| `src/museum/programme.js` | 영상 프로그램, 공식 영상 ID와 공개일, 시간 전시 6막, 확인된 공연 날짜와 출처 |
| `src/museum/copy.js` | 로비·별자리·두 방·개인 전시·컬렉션·포스터·상영·시간 전시의 한국어 / 영어 / 일본어 문구 |
| `src/museum/model.js` | 두 작품을 연결하는 구성, 한국어·영어·일본어로 별도 편집한 대표 조합, 공유·출력 규격 |
| `src/museum/sky-art.js` | 별의 배치와 선 연결, 페이지와 포스터가 공유하는 좌표 |
| `src/museum/poster-art.js` | 인쇄물 판형 8종, 출력 활자, 사진 자격·표기 기준 |
| `src/exhibition/collections/editions.json` 및 `collections/<id>/edition.json` | 개별 기획전의 공개 상태, 방, 글·사진, 도록, 투어 및 출처 |
| `src/exhibition/collections/andless/rooms/sXX.json` | 해당 방에 연결된 ANDLESS의 3개 언어 글·음악·작품 세부 |
| `src/portraits.json`, `public/portraits/` | 현재 걸려 있는 원본 출처·작가·라이선스·AVIF·WebP 변형 |
| `src/museum-entry.js`, `public/media/triples-mark.webp` | 입구 심볼 및 실제 ANDLESS 초상 여부에 따른 작은 전시 표제 |

휴대폰에서 GitHub 파일의 연필 버튼으로 글과 날짜를 수정합니다. 한 기획전을 보존하면서 다른 기획전을 만들려면 새 ID로 기획전 폴더와 목록을 추가하고 원본 기획전 폴더를 보관합니다. 공개 가능한 전시 글, 권리가 확인된 사진 및 정확한 출처가 갖춰진 뒤 공개 상태를 켭니다. 새 촬영일, 원본의 공식 공개일, 페이지에 전시를 공개한 날짜는 별도로 기록합니다. 현재 첫 기획전은 ANDLESS이고, 새 기획전의 데이터가 들어오면 시즌 연결과 프로그램 문구를 해당 기획전에 맞게 편집합니다.

공연 일정은 한국 달력의 날짜로 표기합니다. 해외 일정의 현지 날짜와 한국 날짜가 달라지는 경우 KST 기준일을 명시합니다. 공연 범위는 해당 날짜에만 표시하고 음반 기념일과 공개 생일의 월일은 매년 다시 표시합니다. 생일은 기존 기획전의 공개 프로필 기록을 읽어 빌드에서 만듭니다. 관람객이 자동 조명을 선택하면 그 밝기는 기기 현지 시간을 사용합니다.

## 영화 예술관과 시간의 전시관

아래는 실제 화면에서 연결하는 자료입니다. 영상 공개일과 활동 날짜는 별도 열에 둡니다. 해설은 전시의 관람 제안으로 작성했습니다. 영화관에서 여는 외부 플레이어를 닫거나 방을 바꾸면 해당 프레임이 제거됩니다.

| 시간 전시 | 공개일·자료 | 대표 영상 |
| --- | --- | --- |
| ACCESS | 2022-10-28 · [음반](https://www.melon.com/album/detail.htm?albumId=11089306) | [Generation](https://www.youtube.com/watch?v=0cZ7o0Wn_dc) |
| ASSEMBLE | 2023-02-13 · [음반](https://www.melon.com/album/detail.htm?albumId=11173138) | [Rising](https://www.youtube.com/watch?v=3TQd2ahq6oU) |
| ASSEMBLE24 | 2024-05-08 · [음반](https://www.melon.com/album/detail.htm?albumId=11482512) | [Girls Never Die](https://www.youtube.com/watch?v=2tda_TCjz8w) |
| ASSEMBLE25 | 2025-05-12 · [음반](https://music.apple.com/us/album/assemble25/1813833584) | [깨어 (Are You Alive)](https://www.youtube.com/watch?v=pTycfmVzdl8) |
| LOVE&POP pt.1 | 2026-06-01 · [음반](https://www.melon.com/album/detail.htm?albumId=13693526) | [Baby Flower](https://www.youtube.com/watch?v=6q8UMVXhXsE) |
| Andless | 2026-10-16 · [레이블 발매 정보](https://www.melon.com/album/detail.htm?albumId=14758989) | [Andless](https://www.youtube.com/watch?v=uqJ6GDJSyfY) |

| ANDLESS 자료 | 날짜와 용도 | 출처 |
| --- | --- | --- |
| 서울 공연 | 2026-10-10–11 · 공연일 | [Ticketlink 공식 안내](https://www.ticketlink.co.kr/help/notice/65655) |
| 서울 공연 영상 | 2026-10-19 · 공식 영상 공개일 | [tripleS 공식 YouTube](https://www.youtube.com/watch?v=swRnA365whY) |
| MV Reaction | 2026-10-17 · 공식 영상 공개일 | [tripleS 공식 YouTube](https://www.youtube.com/watch?v=glsCrrX-TXQ) |
| 서울 DAY 2 포토 비하인드 | 2026-10-11 · 공연일. 기존 조사에 기록된 게시일은 2026-11-24 | [공식 COSMO](https://www.triplescosmos.com/channels/L2NoYW5uZWxzLzIyODk2/B00001/posts/andless-seoul-day2-772237) |
| 도쿄 공연 | 2026-10-31 · 공연일 | [Sony Music Japan 공식 공연 안내](https://www.sonymusic.co.jp/artist/tripleS/live/) |

발매 교차 확인은 [일본 공식 디스코그래피](https://www.triples-official.jp/discography/)를, 인물 자료는 [일본 공식 프로필](https://www.triples-official.jp/profile/)을 사용했습니다. 24개 방의 개별 글·공식 발언·음악 선정과 출처는 기존 [확장판 출처 장부](EXPANSION-SOURCES-KO.md)에 있습니다. 신규 프로그램 자료 확인일은 2026-11-28입니다.

## 사진과 심볼 이용

| 에셋 | 적용·확인 범위 | 표기 |
| --- | --- | --- |
| S01–S24 인물 사진 | 직전 ZIP의 K-POPIT ASSEMBLE24 쇼케이스 사진 24장과 AVIF/WebP 96개 변형 유지. Wikimedia Commons 파일 페이지에서 CC BY 3.0 확인 | 각 공간·도록에서 작가 및 라이선스와 원본 링크. 출력은 확인된 사진만 선택할 수 있고, PNG에도 작가·원본 파일명·라이선스·크기 조정 표기 포함 |
| ANDLESS 공식 영상·사진 | ANDLESS는 기획전 주제와 외부 연결로 지원. 이 단계에서 추가한 ANDLESS 사진 파일 0장. 공식 단체 사진 재배포 권한도 미확인 | 로비와 전시 안내의 공식 출처를 사용. 포스터의 기획전 유형은 원본 생성 도형을 사용 |
| tripleS 흰 심볼 | 사용자가 첨부한 PNG에서 밝기를 알파로 옮겨 흰색 형태를 추출. 264 × 440px, 투명 무손실 WebP, 18,342바이트. 공개 이용 허락은 미확인 | 입구의 전시 대상 심볼로만 사용. 메인 타이틀 아래 비공식 팬 전시 표기. 포스터 PNG와 파비콘에는 심볼 없음 |
| 영상·음원 | 공식 영상 링크와 관람객 요청 뒤 추가되는 외부 플레이어. 기존 생성 환경음은 유지 | 게시처 콘텐츠를 연결하며 동영상·음원을 ZIP에 복제하지 않음 |

공식 게시물의 공개 여부와 복제 허락은 별개의 확인 항목입니다. COSMO 이용약관은 플랫폼 콘텐츠 권리를 다루고, MODHAUS 미국 공식 스토어 이용약관은 스토어 소재를 다룹니다. 첨부 심볼의 전시 공개 사용에 해당하는 포괄 허락은 확인되지 않았습니다. [COSMO 이용약관](https://static.cosmo.fans/pages/terms.html) · [MODHAUS 미국 공식 스토어 약관](https://shopus.mod-haus.com/policies/terms-of-service) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)

## 보관과 공유

개인 전시 제목은 60자, 소개는 220자, 동선은 최대 12작품입니다. 내보낸 JSON과 공유 URL에는 작품 ID, 순서, 작성한 글 및 인쇄 설정이 들어갑니다. 받는 사람은 링크 속 전시를 볼 수 있습니다. 공개 게시판이나 계정이 없고, 기기 간 보관은 JSON 내보내기를 사용합니다. 컬렉션은 이미지 파일 대신 원본 작품 ID나 포스터 조판 설정을 기록합니다. 기기에서 사이트 데이터를 지우거나 브라우저를 바꾸면 저장 자료가 이전되지 않으므로 필요한 전시는 내보내 둡니다.
