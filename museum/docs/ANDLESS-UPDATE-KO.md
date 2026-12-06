# THE 24TH ROOM 업데이트

현재 공개 주소는 [THE 24TH ROOM](https://bbangshion.github.io/the-24th-room/)입니다. 기존 저장소에서 ZIP을 읽어 빌드하는 GitHub Actions에 바로 적용할 수 있도록 소스의 최상위 폴더를 `the-24th-room/`으로 유지했습니다.

## 휴대폰에서 적용

1. 전체 업데이트 ZIP을 다운로드합니다. Android의 내 파일에서 이름을 **`the-24th-room.zip`**으로 맞춥니다.
2. [기존 GitHub 저장소](https://github.com/bbangshion/the-24th-room) 최상단에서 **Add file → Upload files**를 연 뒤, 압축된 상태의 ZIP을 올리고 기본 브랜치에 커밋합니다.
3. [Actions](https://github.com/bbangshion/the-24th-room/actions)에서 **Deploy THE 24TH ROOM from ZIP**이 성공했는지 확인합니다. 저장소 최상단 ZIP이 바뀌면 기존 워크플로가 실행됩니다. 필요한 경우 워크플로의 **Run workflow**로 수동 실행할 수 있습니다.
4. 공개 사이트를 한 번 새로고침합니다. **전시 지도 → S21 김채원 → 작품만 보기**가 새로 표시되면 업데이트가 적용된 상태입니다. 이전 관람 기록은 기존 브라우저에 남습니다.

Pages의 게시 원본은 현재 사용 중인 **GitHub Actions** 설정을 그대로 사용합니다. 소스에서 빌드할 때 `PAGES_BASE`가 기존 경로를 적용하며, SNS 공유 이미지는 현재 공개 주소를 가리킵니다. 다른 소유 도메인으로 배포할 때는 빌드의 `SITE_URL` 환경 변수에 도메인 또는 HTTPS 베이스 경로를 지정할 수 있습니다.

## 변경 파일 묶음 적용

별도로 제공하는 변경 파일 ZIP은 기존 소스를 폴더로 보관하고 직접 편집하는 경우에 사용합니다. 첨부 원본과 같은 빌드가 들어 있는 프로젝트의 상위 폴더에서 풀면 바뀐 경로만 덮어쓸 수 있습니다. 기존 전체 소스가 갖춰진 상태에서 `npm run build && npm test`로 확인합니다. 현재 저장소의 ZIP 배포에는 위의 전체 업데이트 ZIP을 사용합니다.

## 로컬 확인

Node.js 22 이상에서 프로젝트 폴더를 연 뒤 실행합니다.

```sh
PAGES_BASE=/the-24th-room npm run build
npm test
PREVIEW_BASE=/the-24th-room npm run preview
```

배포용 정적 결과는 실행할 때 `dist/`에 만들어집니다.
