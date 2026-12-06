# 휴대폰에서 THE 24TH ROOM 갱신

## 현재 ZIP 배포에 적용

1. **`the-24th-room-exhibition-expansion.zip`**을 휴대폰에 내려받습니다.
2. 파일 관리 앱에서 이름을 **`the-24th-room.zip`**으로 바꿉니다. 압축된 상태를 유지합니다.
3. [기존 저장소](https://github.com/bbangshion/the-24th-room)의 `main` 브랜치 최상단에서 **Add file → Upload files**를 선택합니다. 같은 이름의 ZIP을 올리고 커밋합니다. 기본 브랜치나 Pages 주소의 변경은 필요하지 않습니다.
4. [Actions](https://github.com/bbangshion/the-24th-room/actions)에서 **Deploy THE 24TH ROOM from ZIP** 실행을 열고 배포 작업까지 초록색인지 확인합니다.
5. [전시 지도](https://bbangshion.github.io/the-24th-room/#/map)를 새로고침합니다. **전시 안내 → 전시 도록**이 열리면 새 빌드가 적용된 상태입니다. 직접 주소는 [S21](https://bbangshion.github.io/the-24th-room/#/s21)에서 확인할 수 있습니다.

업로드 직후 기존 탭이 이전 화면을 보여 주면 배포가 완료된 뒤 페이지를 한 번 더 새로고침합니다. 처음 열어 보는 방과 도록은 연결이 필요할 수 있습니다. 기존 기기의 관람 기록을 보존하려면 같은 브라우저와 사이트 주소를 사용합니다.

## 변경 파일 ZIP 적용

`the-24th-room-exhibition-expansion-source-update.zip`은 기준 **`the-24th-room-andless.zip`**을 풀어 둔 경우 사용합니다. 프로젝트 폴더의 상위 경로에서 변경 파일 ZIP을 풀어 같은 파일을 덮어씁니다. 배포할 때는 합쳐진 전체 `the-24th-room/` 폴더를 다시 압축하거나 위의 전체 ZIP을 사용합니다. 변경 파일 ZIP만 올리면 빌드에 필요한 기존 파일이 부족합니다.

## 소스 저장소에서 빌드

Node.js 22 이상으로 다음을 실행합니다. 새 패키지 설치는 필요하지 않습니다.

```sh
PAGES_BASE=/the-24th-room npm run build
npm test
PREVIEW_BASE=/the-24th-room npm run preview
```

Pages에 올라가는 결과물은 `dist/`에 생성됩니다. 소스가 저장소 최상단에 풀려 있는 경우 기존 `.github/workflows/pages.yml`을 사용합니다. 루트 도메인 배포는 `PAGES_BASE`를 생략하고, 공개 도메인을 바꿀 때 `SITE_URL`을 새 HTTPS 주소로 지정합니다.

## 이전 전시 복원

기존 ZIP이 있던 커밋이나 보관한 ZIP을 같은 파일명과 같은 위치로 복원합니다. 기존 Actions가 다시 완료된 뒤 새로고침합니다. 브라우저의 관람 기록과 언어는 사이트의 기존 저장 키를 계속 사용합니다.
