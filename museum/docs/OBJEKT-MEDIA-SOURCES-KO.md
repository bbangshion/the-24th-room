# Objekt 이미지 출처와 이용 범위

## 원본 사진 표시 업데이트

작품 벽면과 감상실에서 카탈로그의 원본 주소를 브라우저가 직접 엽니다. 사진은 화면 가까이 왔을 때 불러오고, 뒷면은 선택했을 때 불러옵니다. 원본 응답을 받지 못하면 기존 카탈로그 색면과 원본 보기 동선이 남습니다. 설치미술, 무한 벽면 전체 보기와 PNG 출력은 기존 색면을 사용합니다.

아래 자료는 최초 Objekt Museum 패키지의 이미지 출처와 파일 이용 범위를 기록합니다.

**2026년 11월 28일 KST**. 첨부 WAV ARCHIVE의 `objekt-collection/data/objekt-top.json`에 있는 12,095개 기록을 읽었다. `createdAt` 값은 2022년 8월 1일에서 2026년 11월 27일 사이이며, 카탈로그에 기록된 시각으로 표시한다. 발행일·촬영일은 별도 근거가 있을 때 확인할 수 있다.

## 첨부본의 이미지 주소

| 필드 | 기록 수 | 서로 다른 주소 | 주소 출처 |
| --- | ---: | ---: | --- |
| 미러 앞면 `frontImage` | 12,095 | 12,095 | `media.objekt.top` |
| 미러 썸네일 `thumbnailImage` | 12,095 | 12,095 | `media.objekt.top` |
| 미러 뒷면 `backImage` | 11,837 | 11,837 | `media.objekt.top` |
| 카탈로그 원본 참조 `originalFrontImage` | 12,095 | 12,095 | `imagedelivery.net` 10,292건, `resources.cosmo.fans` 1,802건, `a6056a84169c4302bbb29edd133b91f1.cosmo.fans` 1건 |
| 카탈로그 원본 참조 `originalBackImage` | 11,837 | 10,019 | `imagedelivery.net` 10,317건, `resources.cosmo.fans` 1,520건 |
| 영상 주소 `frontMedia` | 158 | 158 | `media.objekt.top` |

앞면 주소는 12,095개 모두 있고 뒷면 정보는 258개에서 비어 있다. 서로 다른 작품이 같은 뒷면 원본 주소를 쓰는 경우가 있어 작품 ID를 기준으로 집계했다. `imagedelivery.net` 주소는 같은 제공 계정 경로로 연결된다. `original`, `3x`, `4x`는 주소에 붙은 전송 변형 이름이다. 주소 수에서 해상도, 실제 파일 수, 서비스 가용 여부를 계산할 수 없다. WAV ARCHIVE의 `objekt-collection/portraits`에는 멤버 초상 WebP 24개가 별도로 들어 있다.

카탈로그 주소는 모두 HTTPS로 기록돼 있다. `originalFrontImage`와 `originalBackImage`에는 쿼리 또는 프래그먼트가 없다. 앞면 주소 4개를 호스트별로 하나씩 골라 리디렉션을 따라가지 않는 `HEAD` 요청을 5초 제한으로 시도했다. 네 곳 모두 실행 환경에서 응답을 받지 못했다. 파일 응답 상태, 용량, 실제 픽셀 크기, CORS는 미확인이다. 원격 이미지와 영상 파일을 내려받은 건수는 0건이다.

`backgroundColor`와 `textColor`는 WAV 스냅샷에 수록된 배경 및 문자색 값이다. 배경색 12,095건은 미술관 시각화에 사용할 수 있는 카탈로그 메타데이터다. 원본에서 추출한 대표색과 멤버의 공식 상징색에는 각각 별도 출처가 필요하다. WAV ARCHIVE의 기존 갱신 워크플로에는 Objekt Tracker의 메타데이터 피드가 지정돼 있다. [첨부 워크플로의 Objekt Tracker 피드](https://objekt.top/api/v1/collections?artist=triples)

## 권리 출처와 운영 방식

MODHAUS의 COSMO 앱 소개는 Objekt를 아티스트의 시즌별 디지털 굿즈로 설명한다. COSMO 이용약관 제25조는 MODHAUS 및 제휴업체의 저작권 귀속과 사전 동의에 관한 조항을 두고 있다. 공개된 약관과 첨부 파일에서는 이번 전시의 Objekt 이미지 재게시, 썸네일 제작, 색채 분석과 포스터 출력에 관한 이용 허가를 확인하지 못했다. WAV ARCHIVE의 미러 주소와 CDN 응답은 허가 근거로 사용하지 않았다. [COSMO 이용약관 제25조](https://static.cosmo.fans/pages/terms.html) · [MODHAUS COSMO 앱 소개](https://play.google.com/store/apps/details?id=com.modhaus.cosmo)

| 이용 방식 | 현재 근거 | 적용 |
| --- | --- | --- |
| 카탈로그 메타데이터 표시 | 첨부 WAV 스냅샷 | 명세, 탐색, 정렬, 원본 참조 경로를 작품 ID에 연결 |
| 사용자가 누르는 출처 링크 | 첨부 원본 주소와 공식 서비스 소개 | COSMO 서비스, 카탈로그, 원본 참조 주소를 명시한 출처 링크 제공. 실행 환경 외부 응답은 미확인 |
| Objekt 앞뒤 이미지 화면 삽입·핫링크·CDN 복사 | 권리 범위 미확인 12,095점 | 카탈로그 배경색, 번호, 프레임 등으로 전시 구성 |
| 이미지 원본의 해상도·픽셀 색채 분석·변형 파일 생성 | 권리 범위 미확인 12,095점 | 첨부 배경색 사용. 향후 승인 받은 로컬 파일만 사전 처리에 사용 |
| 포스터·도록에 공식 Objekt 이미지 포함 | 별도 내보내기 허가 미확인 | 카탈로그 메타데이터와 독립 전시 그래픽을 이용한 구성 |
| 기존 초상·로고·ANDLESS 출처 | Phase 4 자료와 동일 | 기존 에셋의 출처 및 이용 기록을 유지. 기존 초상 24장은 ASSEMBLE24 쇼케이스 출처이고 ANDLESS 공식 사진은 게시물 링크로 연결돼 있음 |

권한을 추가로 확보할 때는 작품·앞뒷면마다 권리자, 승인 증빙, 확인일, 허용 범위를 기록한다. 화면 게시와 이미지 변형, 사전 색채 분석, 관람객의 파일 내보내기에는 해당 권리자의 승인 범위를 확인한다. 기존 사진과 로고의 출처는 기준 ZIP의 [Complete Collection 보고서](COMPLETE-COLLECTION-REPORT-KO.md)에 있다.

## 승인 파일의 이미지 사전 처리

`scripts/prepare-objekt-media.py`는 Python 3.10+와 Pillow 10+가 설치된 작업 환경에서 실행한다. AVIF 입력에는 AVIF 디코더가 있는 Pillow가 필요하다. 권리 증빙이 담긴 매니페스트와 원본 파일은 비공개 작업 폴더에 둔다. 매니페스트의 `id`는 해당 카탈로그 작품의 안정적인 slug, `side`는 `front` 또는 `back`이다. `rights.status`에 `approved`, `rights.allow`에 `web-display`, `resize`, `color-analysis`를 모두 지정할 수 있는 파일을 입력한다. `verifiedAt`은 `YYYY-MM-DD`, `evidence`는 승인 문서 번호나 비공개 파일을 식별할 수 있는 문자열이다. 허가를 받았을 때 `export`를 별도로 추가한다.

```sh
python scripts/prepare-objekt-media.py \
  --manifest /private/verified-objekt-permissions.json \
  --input-root /private/verified-objekt-originals \
  --output /private/prepared-objekt-media
```

로컬 결과물은 긴 변 96·384·1080px 이하의 WebP와 `index.json`으로 나뉜다. EXIF 방향을 반영하고, 원본 비율과 알파를 유지하며 색상 프로필을 sRGB로 변환한다. 색채 메타데이터는 알파 가중 대표색·보조색, 평균 상대휘도, 채도, 밝기 분포의 5·95백분위 대비, 무채색 여부, 원본과 픽셀 및 변형 파일의 SHA-256을 포함한다. 동일 픽셀 작품은 중복 검사 후보로만 제시한다. 매니페스트의 증빙 문자열은 결과 인덱스에 포함하지 않는다.

입력 해시와 결과 파일 해시가 같으면 해당 작품을 재인코딩하지 않는다. 현재 매니페스트에서 빠진 작품은 결과 인덱스에서 제외된다. 작업 폴더에 남은 예전 파생 파일이 공개 ZIP에 들어가지 않도록 현재 인덱스에 연결된 파일만 배포 묶음으로 복사한다. 새 허가를 반영했을 때 작품 연결과 갱신된 파생 파일을 함께 검증한다. 이번 첨부본에서 새로 게시 가능한 Objekt 파일은 0개다.

## 사전 처리 실제 검수

Python 3.12.14, Pillow 13.0.0에서 직접 만든 색면·투명 합성 이미지로 아래 결과를 얻었다. 실제 Objekt 이미지 크기나 전송량을 예측하는 수치로 사용하지 않는다.

| 변형 | 합성 테스트 결과 | 파일 크기 |
| --- | --- | ---: |
| `tiny` | `test-color-front.objekt-webp-1.9c6a9167382fae6d.96.webp` · 96×48 | 212 B |
| `standard` | `test-color-front.objekt-webp-1.9c6a9167382fae6d.384.webp` · 384×192 | 418 B |
| `view` | `test-color-front.objekt-webp-1.9c6a9167382fae6d.1080.webp` · 1080×540 | 1,530 B |

세 테스트에서 비율·투명도, 대표색·무채색 판정과 해시, 작은 원본의 확대 방지, 변형 파일 해시가 바뀔 때 재생성, 승인 누락·상위 경로·완전 투명 파일의 거부와 기존 인덱스 보존을 확인했다. 합성 테스트 이미지는 배포물에서 제외한다.
