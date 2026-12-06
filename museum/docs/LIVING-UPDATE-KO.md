# 휴대폰에서 THE 24TH ROOM 업데이트

## 현재 GitHub Pages에 적용

1. **`the-24th-room-living-museum.zip`**을 내려받습니다.
2. 파일 앱에서 ZIP 이름을 **`the-24th-room.zip`**으로 바꿉니다. 압축된 상태로 올립니다.
3. [기존 저장소](https://github.com/bbangshion/the-24th-room)의 `main` 브랜치 최상단에서 **Add file → Upload files**를 누릅니다. 같은 위치에 ZIP을 올리고 **Commit changes**를 누릅니다. 버튼이 보이지 않으면 브라우저의 데스크톱 사이트 보기로 전환합니다.
4. [Actions](https://github.com/bbangshion/the-24th-room/actions)에서 **Deploy THE 24TH ROOM from ZIP**을 열어 배포 작업까지 초록색인지 확인합니다. 기존 Pages 설정과 저장소 주소를 이어서 사용합니다.
5. [새 입구](https://bbangshion.github.io/the-24th-room/#/entrance)에서 건축 배경 위 흰 심볼과 **전시 로비** 링크를 확인합니다. 로비의 **창작**에서 **두 방의 전시**를 열고, [S21](https://bbangshion.github.io/the-24th-room/#/s21)의 기존 작품과 관람 기록이 이어지는지 확인합니다.

배포 직후 기존 탭이 이전 화면을 표시하면 Actions가 끝난 뒤 온라인에서 한 번 더 새로고침합니다. 사이트 데이터 삭제는 해당 브라우저의 관람 기록을 지우므로 새 버전을 확인할 때는 기존 데이터와 사이트 주소를 유지합니다. 개인 전시는 **전시 설정 내보내기**, 컬렉션은 **컬렉션 내보내기**로 별도 보관할 수 있습니다.

## 변경 파일만 적용

`the-24th-room-living-museum-source-update.zip`은 직전 **`the-24th-room-exhibition-expansion.zip`**을 풀어 둔 환경에서 사용합니다. 프로젝트 폴더의 상위 경로에 풀어 동일한 경로의 파일을 덮어씁니다. 합쳐진 `the-24th-room/`을 압축하거나 전체 ZIP을 사용해 배포합니다. 변경 파일 ZIP에는 기존 작품과 사진이 빠져 있으므로 ZIP 업로드 워크플로에 적용할 때는 전체 ZIP이 필요합니다.

## 소스에서 빌드

Node.js 22 이상에서 실행합니다. 패키지 설치 과정은 없습니다.

```sh
PAGES_BASE=/the-24th-room npm run build
npm test
PREVIEW_BASE=/the-24th-room npm run preview
```

소스를 저장소 루트에 두는 경우 프로젝트의 `.github/workflows/pages.yml`이 `dist/`를 배포합니다. 커스텀 도메인의 루트에 배포할 때는 `PAGES_BASE`를 비우고 `SITE_URL`에 HTTPS 공개 주소를 넣습니다. 앱의 새 전시 링크는 해시 주소를 사용하므로 경로를 별도로 설정할 필요가 없습니다.

## 공개 및 복원

로고는 사용자가 제공한 파일에서 흰색 형태를 추출한 에셋입니다. 공개 사용 범위를 운영자가 확인합니다. 권리 확인 전에 로고를 숨겨 배포하려면 `src/museum-entry.js`의 `entranceMark`를 `false`로 바꿔 빌드합니다. 관련 출처는 [콘텐츠 관리](LIVING-CONTENT-KO.md)에 있습니다.

직전 전시를 복원하려면 이전에 사용한 전체 ZIP을 같은 이름과 위치로 되돌려 커밋합니다. 기존 관람 기록, 언어와 야간 설정은 같은 브라우저에서 이어집니다.
